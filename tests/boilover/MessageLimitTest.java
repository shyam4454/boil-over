package boilover;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class MessageLimitTest {
    private static final long SECOND = 1_000_000_000L;

    @Test
    void allowsABurstAndThenStops() {
        MessageLimit limit = new MessageLimit(90, 5, 0);
        for (int i = 0; i < 5; i++) assertTrue(limit.allow(0));
        assertFalse(limit.allow(0));
    }

    @Test
    void refillsWithTimeButNeverAboveTheBurst() {
        MessageLimit limit = new MessageLimit(1, 2, 0);
        long muchLater = 100 * SECOND;
        assertTrue(limit.allow(muchLater));
        assertTrue(limit.allow(muchLater));
        assertFalse(limit.allow(muchLater));
        assertTrue(limit.allow(muchLater + SECOND));
    }

    @Test
    void aNormalBrowserIsNeverStopped() {
        MessageLimit limit = new MessageLimit(90, 240, 0);
        for (int step = 1; step <= 60 * 60; step++) assertTrue(limit.allow(step * SECOND / 60));
    }
}
