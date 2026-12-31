package boilover;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class RoomsTest {
    private static final int MOST_ROOMS = 5;
    private static final int MOST_FOR_ONE_ADDRESS = 2;

    private final Rooms rooms = new Rooms(new Limits(
        MOST_ROOMS, MOST_FOR_ONE_ADDRESS, Duration.ofMinutes(10), 6, 90, 240, Duration.ofSeconds(10)));

    @Test
    void oneAddressCannotUseUpTheServer() {
        for (int i = 0; i < MOST_FOR_ONE_ADDRESS; i++) assertTrue(create("first").isPresent());
        assertTrue(create("first").isEmpty());
        assertTrue(create("second").isPresent());
    }

    @Test
    void theWholeServerHasALimitToo() {
        for (int i = 0; i < MOST_ROOMS; i++) assertTrue(create("address " + i).isPresent());
        assertTrue(create("one more").isEmpty());
    }

    @Test
    void theRoomThatWasEmptyLongestMakesSpace() {
        Room played = create("first").orElseThrow();
        Room empty = create("first").orElseThrow();
        long now = System.nanoTime();
        Connection visitor = new Connection();
        played.join(new Connection(), "", "", now);
        empty.join(visitor, "", "", now);
        assertTrue(create("first").isEmpty());   // somebody is in both rooms

        empty.leave(visitor, now - Rooms.SAFE_EMPTY_TIME.toNanos());
        assertTrue(create("first").isPresent());
        assertNull(rooms.find(empty.code));
        assertNotNull(rooms.find(played.code));
    }

    @Test
    void aRoomThatWasJustLeftKeepsItsPlace() {
        for (int i = 0; i < MOST_FOR_ONE_ADDRESS; i++) {
            Room room = create("first").orElseThrow();
            Connection visitor = new Connection();
            room.join(visitor, "", "", System.nanoTime());
            room.leave(visitor, System.nanoTime());   // for example a phone that lost its signal
        }
        assertTrue(create("first").isEmpty());
    }

    @Test
    void aCodeTypedByHandStillWorks() {
        Room room = create("first").orElseThrow();
        assertSame(room, rooms.find(" " + room.code.toLowerCase() + " "));
    }

    private Optional<Room> create(String address) {
        return rooms.create(BotLevel.NONE, GameLength.POINTS_10, address);
    }
}
