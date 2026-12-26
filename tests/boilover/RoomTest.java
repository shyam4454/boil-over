package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import org.junit.jupiter.api.Test;

class RoomTest {
    private static final Duration MINUTE = Duration.ofMinutes(1);

    private final Room room = new Room("TEST", "address", 2, BotLevel.NONE, GameLength.POINTS_10, 0);

    @Test
    void hasALimitedNumberOfPlaces() {
        Connection first = new Connection();
        assertEquals(Room.JoinResult.JOINED, join(first));
        assertEquals(Room.JoinResult.JOINED, join(new Connection()));
        assertEquals(Room.JoinResult.FULL, join(new Connection()));
        room.leave(first, 0);
        assertEquals(Room.JoinResult.JOINED, join(new Connection()));
    }

    @Test
    void usesFreeNumbersAgainWhenAPlayerIsForgotten() throws InterruptedException {
        Connection first = new Connection();
        join(first);
        join(new Connection());
        room.leave(first, 0);

        Connection third = new Connection();
        join(third);
        assertTrue(third.takeMessage().text().contains("\"id\":3"));   // 1 may still come back
        room.leave(third, 0);

        Connection fourth = new Connection();
        room.join(fourth, "", "", Room.MEMORY_OF_PLAYERS.toNanos());
        assertTrue(fourth.takeMessage().text().contains("\"id\":1"));
    }

    @Test
    void aPlayerWhoComesBackGetsTheSameNumberNameAndKey() throws InterruptedException {
        Connection first = new Connection();
        room.join(first, "Ann", "", 0);
        String welcome = first.takeMessage().text();
        room.leave(first, 0);
        Connection again = new Connection();
        room.join(again, "Somebody else", keyIn(welcome), 1);
        assertEquals(welcome, again.takeMessage().text());
        assertTrue(nextWorld(again).contains("\"name\":\"Ann\""));
    }

    @Test
    void aNewConnectionTakesThePlaceOfItsOwnDeadOneInAFullRoom() throws InterruptedException {
        Connection dead = new Connection();
        join(dead);
        String key = keyIn(dead.takeMessage().text());
        join(new Connection());
        Connection again = new Connection();
        assertEquals(Room.JoinResult.JOINED, room.join(again, "", key, 0));
        assertEquals(Room.JoinResult.FULL, join(new Connection()));

        room.leave(dead, 0);   // the server hears it much later, and it must not remove the new connection
        assertEquals(Room.JoinResult.FULL, join(new Connection()));
    }

    /** Plays against bots until the person has a point, loses the connection and comes back. */
    @Test
    void aPlayerWhoComesBackKeepsTheScore() throws InterruptedException {
        Room fight = new Room("FIGHT", "address", 6, BotLevel.NORMAL, GameLength.POINTS_10, 0);
        Connection person = new Connection();
        fight.join(person, "", "", 0);
        String key = keyIn(person.takeMessage().text());
        int score = 0;
        for (int tick = 0; score == 0 && tick < 200_000; tick++) {
            fight.receive(person, String.valueOf(Movement.SHOOT));
            fight.tick();
            if (tick % 3 == 2) score = scoreOfPerson(person.takeMessage().text());
        }
        assertTrue(score > 0, "the person never got a point");

        fight.leave(person, 0);
        Connection again = new Connection();
        fight.join(again, "", key, 0);
        again.takeMessage();   // the welcome
        for (int i = 0; i < 3; i++) fight.tick();
        assertEquals(score, scoreOfPerson(again.takeMessage().text()));
    }

    @Test
    void aWrongKeyGivesANewPlayer() throws InterruptedException {
        Connection first = new Connection();
        join(first);
        room.leave(first, 0);
        Connection stranger = new Connection();
        room.join(stranger, "", "a guess", 0);
        assertTrue(stranger.takeMessage().text().contains("\"id\":2"));
    }

    @Test
    void theWorldNeverContainsAKey() throws InterruptedException {
        Connection connection = new Connection();
        join(connection);
        String key = keyIn(connection.takeMessage().text());
        assertFalse(nextWorld(connection).contains(key));
    }

    @Test
    void measuresTheDelayAndKeepsItApartFromTheButtons() throws Exception {
        Connection connection = new Connection();
        join(connection);
        for (int i = 0; i < Room.TICKS_PER_QUESTION; i++) room.tick();
        Thread.sleep(30);
        room.receive(connection, String.valueOf(Room.ANSWER + Movement.RIGHT));
        for (int i = 0; i < Connection.OUTBOX_SIZE * 3; i++) room.tick();   // only new messages are left

        assertTrue(connection.pingMillis() >= 30);
        String world = connection.takeMessage().text();
        assertTrue(world.contains("\"ping\":" + connection.pingMillis()));
        assertTrue(world.contains("\"buttons\":" + Movement.RIGHT + ","), world);
    }

    @Test
    void closesOnlyAfterBeingEmptyForLongEnough() {
        assertFalse(room.closeIfEmptyFor(MINUTE, MINUTE.toNanos() - 1));
        assertTrue(room.closeIfEmptyFor(MINUTE, MINUTE.toNanos()));
        assertEquals(Room.JoinResult.CLOSED, join(new Connection()));
    }

    @Test
    void neverClosesWhileSomeoneIsPlaying() {
        join(new Connection());
        assertFalse(room.closeIfEmptyFor(MINUTE, Long.MAX_VALUE));
    }

    @Test
    void ignoresMessagesThatAreNotButtons() throws InterruptedException {
        Connection connection = new Connection();
        join(connection);
        connection.takeMessage();   // the welcome
        for (String bad : new String[] {"hello", "", "-1", "256", "1.5", "99999999999"}) room.receive(connection, bad);
        for (int i = 0; i < 3; i++) room.tick();
        String world = connection.takeMessage().text();
        assertTrue(world.contains("\"x\":100.0"), world);
        assertTrue(world.contains("\"inputsUsed\":0"), world);
    }

    private Room.JoinResult join(Connection connection) {
        return room.join(connection, "", "", 0);
    }

    private String nextWorld(Connection connection) throws InterruptedException {
        for (int i = 0; i < 3; i++) room.tick();
        return connection.takeMessage().text();
    }

    /** People come before bots in the list, so the first score belongs to the person. */
    private static int scoreOfPerson(String world) {
        return Integer.parseInt(world.split("\"score\":")[1].split(",")[0]);
    }

    /** The welcome looks like {"type":"welcome","id":1,"key":"..."} */
    private static String keyIn(String welcome) {
        return welcome.split("\"key\":\"")[1].split("\"")[0];
    }
}
