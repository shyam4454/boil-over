package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import org.junit.jupiter.api.Test;

class RoomTest {
    private static final Duration MINUTE = Duration.ofMinutes(1);

    private final Room room = new Room("TEST", 2, BotLevel.NONE, 0);

    @Test
    void hasALimitedNumberOfPlaces() {
        Connection first = new Connection();
        assertEquals(Room.JoinResult.JOINED, room.join(first, ""));
        assertEquals(Room.JoinResult.JOINED, room.join(new Connection(), ""));
        assertEquals(Room.JoinResult.FULL, room.join(new Connection(), ""));
        room.leave(first);
        assertEquals(Room.JoinResult.JOINED, room.join(new Connection(), ""));
    }

    @Test
    void usesFreeNumbersAgain() throws InterruptedException {
        Connection first = new Connection();
        room.join(first, "");
        room.join(new Connection(), "");
        room.leave(first);
        Connection third = new Connection();
        room.join(third, "");
        assertTrue(third.takeMessage().contains("\"id\":1"));
    }

    @Test
    void measuresTheDelayAndKeepsItApartFromTheButtons() throws Exception {
        Connection connection = new Connection();
        room.join(connection, "");
        for (int i = 0; i < Room.TICKS_PER_QUESTION; i++) room.tick();
        Thread.sleep(30);
        room.receive(connection, String.valueOf(Room.ANSWER + Movement.RIGHT));
        for (int i = 0; i < Connection.OUTBOX_SIZE * 3; i++) room.tick();   // only new messages are left

        assertTrue(connection.pingMillis() >= 30);
        String world = connection.takeMessage();
        assertTrue(world.contains("\"ping\":" + connection.pingMillis()));
        assertTrue(world.contains("\"buttons\":" + Movement.RIGHT + ","), world);
    }

    @Test
    void closesOnlyAfterBeingEmptyForLongEnough() {
        assertFalse(room.closeIfEmptyFor(MINUTE, MINUTE.toNanos() - 1));
        assertTrue(room.closeIfEmptyFor(MINUTE, MINUTE.toNanos()));
        assertEquals(Room.JoinResult.CLOSED, room.join(new Connection(), ""));
    }

    @Test
    void neverClosesWhileSomeoneIsPlaying() {
        room.join(new Connection(), "");
        assertFalse(room.closeIfEmptyFor(MINUTE, Long.MAX_VALUE));
    }

    @Test
    void ignoresMessagesThatAreNotButtons() throws InterruptedException {
        Connection connection = new Connection();
        room.join(connection, "");
        connection.takeMessage();   // the welcome
        for (String bad : new String[] {"hello", "", "-1", "128", "1.5", "99999999999"}) room.receive(connection, bad);
        for (int i = 0; i < 3; i++) room.tick();
        String world = connection.takeMessage();
        assertTrue(world.contains("\"x\":100.0"), world);
        assertTrue(world.contains("\"inputsUsed\":0"), world);
    }
}
