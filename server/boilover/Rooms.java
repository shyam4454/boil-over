package boilover;

import java.security.SecureRandom;
import java.time.Duration;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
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

    /**
     * When there is no space, a room that has been empty for this long makes room for a new one.
     * Long enough for a phone that lost its signal, and short because one school or mobile network can share an address.
     */
    static final Duration SAFE_EMPTY_TIME = Duration.ofSeconds(20);

    private final Limits limits;
    private final SecureRandom random = new SecureRandom();   // an ordinary Random can be predicted
    private final Map<String, Room> rooms = new ConcurrentHashMap<>();
    private final TickTimer timer = new TickTimer();

    Rooms(Limits limits) {
        this.limits = limits;
    }

    /**
     * Creates a room for the person at this address. Returns nothing if there is no space for another room,
     * on the whole server or for this address, or if the server is already too busy.
     */
    synchronized Optional<Room> create(BotLevel botLevel, GameLength length, String creator) {
        if (timer.isTooSlow()) {
            log.warn("No new room, because the ticks are too slow. Rooms now: {}", rooms.size());
            return Optional.empty();
        }
        long now = System.nanoTime();
        List<Room> sameCreator = rooms.values().stream().filter(room -> room.creator.equals(creator)).toList();
        if (!hasSpace(sameCreator, limits.maxRoomsPerAddress(), now)) return Optional.empty();
        if (!hasSpace(List.copyOf(rooms.values()), limits.maxRooms(), now)) return Optional.empty();

        Room room = new Room(unusedCode(), creator, limits.maxPlayers(), botLevel, length, now);
        rooms.put(room.code, room);
        log.info("Room {} created. Rooms now: {}", room.code, rooms.size());
        return Optional.of(room);
    }

    /** If there are too many rooms, tries to close the one that has been empty for the longest time. */
    private boolean hasSpace(List<Room> some, int limit, long now) {
        if (some.size() < limit) return true;
        Room longestEmpty = some.stream().max(Comparator.comparingLong(room -> room.emptyNanos(now))).orElseThrow();
        if (!longestEmpty.closeIfEmptyFor(SAFE_EMPTY_TIME, now)) return false;
        remove(longestEmpty);
        return true;
    }

    /** Returns null if there is no such room. People may type a code by hand, so small letters and spaces are fine. */
    Room find(String code) {
        return rooms.get(code.strip().toUpperCase(Locale.ROOT));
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
