package boilover;

import java.security.SecureRandom;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** All the rooms on this server. It creates them, finds them by code, and removes empty ones. */
@Component
class Rooms {
    private static final Logger log = LoggerFactory.getLogger(Rooms.class);

    /** No 0, O, 1, I or L, because people mix them up. */
    private static final String CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 8;   // more than 800 billion codes, so guessing one is hopeless

    private final Limits limits;
    private final SecureRandom random = new SecureRandom();   // an ordinary Random can be predicted
    private final Map<String, Room> rooms = new ConcurrentHashMap<>();
    private final TickTimer timer = new TickTimer();

    Rooms(Limits limits) {
        this.limits = limits;
    }

    /** Returns nothing if the server has no space for another room. */
    synchronized Optional<Room> create(BotLevel botLevel) {
        if (rooms.size() >= limits.maxRooms()) return Optional.empty();
        Room room = new Room(unusedCode(), limits.maxPlayers(), botLevel, System.nanoTime());
        rooms.put(room.code, room);
        log.info("Room {} created. Rooms now: {}", room.code, rooms.size());
        return Optional.of(room);
    }

    /** Returns null if there is no such room. */
    Room find(String code) {
        return rooms.get(code);
    }

    /** Runs 60 times a second on the game loop thread. */
    void tick() {
        long now = System.nanoTime();
        for (Room room : rooms.values()) {
            try {
                if (room.closeIfEmptyFor(limits.emptyRoomTimeout(), now)) remove(room);
                else room.tick();
            } catch (RuntimeException e) {
                // Without this catch, a mistake in one room would silently stop the loop for every room
                log.error("Room {} failed", room.code, e);
            }
        }
        timer.add(System.nanoTime() - now, rooms.size());
    }

    private void remove(Room room) {
        rooms.remove(room.code);
        log.info("Room {} was empty and is closed. Rooms now: {}", room.code, rooms.size());
    }

    private String unusedCode() {
        String code = randomCode();
        while (rooms.containsKey(code)) code = randomCode();
        return code;
    }

    private String randomCode() {
        StringBuilder code = new StringBuilder();
        for (int i = 0; i < CODE_LENGTH; i++) {
            code.append(CODE_LETTERS.charAt(random.nextInt(CODE_LETTERS.length())));
        }
        return code.toString();
    }
}
