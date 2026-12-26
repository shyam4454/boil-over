package boilover;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;

class TickTimerTest {
    private final TickTimer timer = new TickTimer();

    private void addTenSeconds(long milliseconds) {
        for (int i = 0; i < 10 * Room.TICKS_PER_SECOND; i++) timer.add(TimeUnit.MILLISECONDS.toNanos(milliseconds), 3);
    }

    @Test
    void aSlowServerTakesNoNewRoomsUntilItIsFastAgain() {
        assertFalse(timer.isTooSlow());
        addTenSeconds(12);
        assertTrue(timer.isTooSlow());
        addTenSeconds(2);
        assertFalse(timer.isTooSlow());
    }
}
