package boilover;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.UUID;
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
        Movement.LEFT | Movement.RIGHT | Movement.FLY | Movement.DOWN | Movement.SHOOT | Fight.REPLAY | Fight.SWITCH;

    /** Not a button. The browser repeats the newest question here, so that we can measure its delay. */
    static final int ANSWER = 64;

    /** The question is 0 for this many ticks, then 1, and so on. client/net.js works it out from the tick. */
    static final int TICKS_PER_QUESTION = 2 * TICKS_PER_SECOND;

    /** How long we remember a player who has gone, for example because a phone lost its signal. */
    static final Duration MEMORY_OF_PLAYERS = Duration.ofMinutes(2);

    private static final Logger log = LoggerFactory.getLogger(Room.class);

    final String code;
    final String creator;   // the address that made this room. See ClientAddress.
    private final int maxPlayers;
    private final Map<Connection, Player> players = new ConcurrentHashMap<>();
    private final Map<String, LeftPlayer> leftPlayers = new LinkedHashMap<>();   // by key, oldest first. Same rule as below.
    private boolean closed;      // used only in synchronized methods
    private long emptySince;     // used only in synchronized methods. System.nanoTime()

    // Used only by the game loop
    private final Fight fight;
    private final Bots bots;
    private long ticks;

    /** Somebody who has gone but may come back. The score counts only in the same round. */
    private record LeftPlayer(Player player, int round, long leftAt) {
    }

    Room(String code, String creator, int maxPlayers, BotLevel botLevel, GameLength length, long now) {
        this.code = code;
        this.creator = creator;
        this.maxPlayers = maxPlayers;
        this.emptySince = now;
        Random random = new Random();
        this.fight = new Fight(random, length);
        this.bots = new Bots(botLevel, random);
    }

    /**
     * A browser has connected. The key is empty the first time. A browser that comes back sends the key from
     * its welcome message, and gets its number and its score again.
     *
     * It is synchronized so that two browsers cannot both take the last place,
     * and nobody can join a room while it is being closed.
     */
    synchronized JoinResult join(Connection connection, String wantedName, String key, long now) {
        if (closed) return JoinResult.CLOSED;
        forgetOldPlayers(now);
        // We may not know yet that the old connection is dead. Its place now belongs to the new one.
        Connection oldConnection = connectionOf(key);
        if (oldConnection != null) leave(oldConnection, now);
        if (players.size() >= maxPlayers) return JoinResult.FULL;

        LeftPlayer before = leftPlayers.remove(key);
        Player player = before == null ? newPlayer(wantedName) : playerAgain(before);
        // Send the welcome before adding the player, so that it always arrives before the first world message
        connection.send(new OutgoingMessage(Messages.welcome(player.id, player.key)));
        players.put(connection, player);
        log.info("Room {}: player {} {}. Playing now: {}",
            code, player.id, before == null ? "joined" : "came back", players.size());
        return JoinResult.JOINED;
    }

    private Player newPlayer(String wantedName) {
        int id = firstFreeId();
        String key = UUID.randomUUID().toString();   // Java makes it so that nobody can guess it
        String name = PlayerName.makeUnique(PlayerName.clean(wantedName, "Player " + id), usedNames());
        return new Player(id, false, name, key);
    }

    /** Not the names of players who have left. Otherwise you would get a number when you load the page again. */
    private List<String> usedNames() {
        return players.values().stream().map(player -> player.name).toList();
    }

    /**
     * A new object, because the game loop may still be using the old one for this tick.
     * The new browser connection also counts its presses from zero.
     */
    private Player playerAgain(LeftPlayer before) {
        Player old = before.player();
        Player player = new Player(old.id, false, old.name, old.key);
        if (before.round() == fight.round()) player.score = old.score;
        return player;
    }

    /** Returns null if nobody who is playing has this key. */
    private Connection connectionOf(String key) {
        for (Map.Entry<Connection, Player> entry : players.entrySet()) {
            if (entry.getValue().key.equals(key)) return entry.getKey();
        }
        return null;
    }

    private void forgetOldPlayers(long now) {
        leftPlayers.values().removeIf(left -> now - left.leftAt() >= MEMORY_OF_PLAYERS.toNanos());
    }

    /**
     * Small numbers are used again, so that everyone in a room has a different colour.
     * The number of a player who may come back stays free for them.
     */
    private int firstFreeId() {
        int id = 1;
        while (isUsed(id)) id++;
        return id;
    }

    private boolean isUsed(int id) {
        return players.values().stream().anyMatch(player -> player.id == id)
            || leftPlayers.values().stream().anyMatch(left -> left.player().id == id);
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

    /** A browser has gone. We remember its player for a while. */
    synchronized void leave(Connection connection, long now) {
        Player player = players.remove(connection);
        if (player == null) return;
        if (players.isEmpty()) emptySince = now;
        leftPlayers.put(player.key, new LeftPlayer(player, fight.round(), now));
        // Somebody who joins and leaves again and again must not fill our memory
        if (leftPlayers.size() > maxPlayers) leftPlayers.remove(leftPlayers.keySet().iterator().next());
        log.info("Room {}: player {} left. Playing now: {}", code, player.id, players.size());
    }

    /** How long nobody has been here. 0 while somebody is playing. */
    synchronized long emptyNanos(long now) {
        return players.isEmpty() ? now - emptySince : 0;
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
        everyone.addAll(bots.play(everyone, fight));

        for (Player player : everyone) {
            if (!player.isKnockedOut()) player.move();
        }
        Spacing.slideApart(everyone);
        fight.step(everyone);

        if (ticks % TICKS_PER_WORLD_MESSAGE != 0) return;
        players.forEach((connection, player) -> player.pingMillis = connection.pingMillis());
        if (ticks % TICKS_PER_QUESTION == 0) askEveryone();
        sendWorld(everyone);
        fight.forgetEndedShots();
    }

    /** The world message with this tick is the question. */
    private void askEveryone() {
        int question = (int) (ticks / TICKS_PER_QUESTION % 2);
        long now = System.nanoTime();
        for (Connection connection : players.keySet()) connection.ask(question, now);
    }

    /** Sends the same message to every browser. */
    private void sendWorld(List<Player> everyone) {
        OutgoingMessage message = new OutgoingMessage(Messages.world(ticks, everyone, fight));
        for (Connection connection : players.keySet()) {
            connection.send(message);   // never waits, so a slow browser cannot stop the game
        }
    }
}
