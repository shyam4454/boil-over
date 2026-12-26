package boilover;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * One game with its own players. It moves them and sends their positions.
 * It knows nothing about WebSockets, and rooms know nothing about each other.
 *
 * join, receive and leave run on threads that belong to the connections.
 * tick runs on the game loop thread. They share the players safely like this:
 * - the map allows many threads to add, remove and read at the same time;
 * - only the game loop moves a player;
 * - a connection thread only adds to the player's InputQueue, which is synchronized;
 * - bots and the fight belong to the game loop alone.
 */
class Room {
    enum JoinResult { JOINED, FULL, CLOSED }

    static final int TICKS_PER_SECOND = 60;
    private static final int TICKS_PER_WORLD_MESSAGE = 3;   // 60 / 3 = 20 messages a second
    private static final int ALL_BUTTONS =
        Movement.LEFT | Movement.RIGHT | Movement.FLY | Movement.DOWN | Movement.SHOOT | Fight.REPLAY;

    /** Not a button. The browser repeats the newest question here, so that we can measure its delay. */
    static final int ANSWER = 64;

    /** The question is 0 for this many ticks, then 1, and so on. client/net.js works it out from the tick. */
    static final int TICKS_PER_QUESTION = 2 * TICKS_PER_SECOND;

    private static final Logger log = LoggerFactory.getLogger(Room.class);

    final String code;
    private final int maxPlayers;
    private final Map<Connection, Player> players = new ConcurrentHashMap<>();
    private boolean closed;      // used only in synchronized methods
    private long emptySince;     // used only in synchronized methods. System.nanoTime()

    // Used only by the game loop
    private final Fight fight;
    private final Bots bots;
    private long ticks;

    Room(String code, int maxPlayers, BotLevel botLevel, long now) {
        this.code = code;
        this.maxPlayers = maxPlayers;
        this.emptySince = now;
        Random random = new Random();
        this.fight = new Fight(random);
        this.bots = new Bots(botLevel, random);
    }

    /**
     * A browser has connected. It is synchronized so that two browsers cannot both take the last place,
     * and nobody can join a room while it is being closed.
     */
    synchronized JoinResult join(Connection connection, String wantedName) {
        if (closed) return JoinResult.CLOSED;
        if (players.size() >= maxPlayers) return JoinResult.FULL;
        int id = firstFreeId();
        Player player = new Player(id, false, PlayerName.clean(wantedName, "Player " + id));
        // Send the welcome before adding the player, so that it always arrives before the first world message
        connection.send(Messages.welcome(player.id));
        players.put(connection, player);
        log.info("Room {}: player {} joined. Playing now: {}", code, player.id, players.size());
        return JoinResult.JOINED;
    }

    /** Small numbers are used again, so that everyone in a room has a different colour. */
    private int firstFreeId() {
        int id = 1;
        while (isUsed(id)) id++;
        return id;
    }

    private boolean isUsed(int id) {
        return players.values().stream().anyMatch(player -> player.id == id);
    }

    /** A browser sent the buttons for one of its steps, for example "5". */
    void receive(Connection connection, String text) {
        int number;
        try {
            number = Integer.parseInt(text);
        } catch (NumberFormatException e) {
            return;   // Not a number. Logging it would let one bad browser fill our log.
        }
        if (number < 0 || number > (ALL_BUTTONS | ANSWER)) return;
        connection.answer((number & ANSWER) == 0 ? 0 : 1, System.nanoTime());

        // Only store the buttons. The game loop moves the player.
        Player player = players.get(connection);
        if (player != null) player.inputs.add(number & ALL_BUTTONS);
    }

    /** A browser has gone. */
    synchronized void leave(Connection connection) {
        Player player = players.remove(connection);
        if (player == null) return;
        if (players.isEmpty()) emptySince = System.nanoTime();
        log.info("Room {}: player {} left. Playing now: {}", code, player.id, players.size());
    }

    /** Closes this room if nobody has been here for this long. Returns true if it is now closed. */
    synchronized boolean closeIfEmptyFor(Duration time, long now) {
        if (players.isEmpty() && now - emptySince >= time.toNanos()) closed = true;
        return closed;
    }

    /** Runs 60 times a second. */
    void tick() {
        if (players.isEmpty()) return;   // nobody is watching
        ticks++;

        List<Player> everyone = new ArrayList<>(players.values());
        for (Player player : everyone) player.buttons = player.inputs.next();
        everyone.addAll(bots.play(everyone, fight.stoveState()));

        for (Player player : everyone) {
            if (!player.isKnockedOut()) player.move();
        }
        fight.step(everyone);

        if (ticks % TICKS_PER_WORLD_MESSAGE != 0) return;
        players.forEach((connection, player) -> player.pingMillis = connection.pingMillis());
        if (ticks % TICKS_PER_QUESTION == 0) askEveryone();
        sendWorld(everyone);
    }

    /** The world message with this tick is the question. */
    private void askEveryone() {
        int question = (int) (ticks / TICKS_PER_QUESTION % 2);
        long now = System.nanoTime();
        for (Connection connection : players.keySet()) connection.ask(question, now);
    }

    /** Sends the same message to every browser. */
    private void sendWorld(List<Player> everyone) {
        String message = Messages.world(ticks, everyone, fight);
        for (Connection connection : players.keySet()) {
            connection.send(message);   // never waits, so a slow browser cannot stop the game
        }
    }
}
