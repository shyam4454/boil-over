package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;

class ConnectionTest {
    private static final long START = System.nanoTime() + TimeUnit.SECONDS.toNanos(1);   // after the connection exists

    private final Connection connection = new Connection();

    private void playAndPing(long now) {
        connection.buttonsArrived();
        assertTrue(connection.startPing(now));
    }

    private static long after(long millis) {
        return START + TimeUnit.MILLISECONDS.toNanos(millis);
    }

    @Test
    void measuresTheTimeToTheBrowserAndBack() {
        playAndPing(START);
        connection.pongArrived(after(180));
        assertEquals(180, connection.pingMillis());
    }

    @Test
    void asksOnlyEveryTwoSeconds() {
        playAndPing(START);
        connection.buttonsArrived();
        assertFalse(connection.startPing(after(1999)));
        assertTrue(connection.startPing(after(2000)));
    }

    @Test
    void neverPingsASilentBrowser() {
        playAndPing(START);
        assertFalse(connection.startPing(after(60_000)));
    }

    @Test
    void ignoresAnAnswerThatNobodyAskedFor() {
        connection.pongArrived(START);
        assertEquals(0, connection.pingMillis());
    }

    @Test
    void aVeryLateAnswerHasALimit() {
        playAndPing(START);
        connection.pongArrived(after(60_000));
        assertEquals(1000, connection.pingMillis());
    }
}
