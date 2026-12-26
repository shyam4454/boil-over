package boilover;

import java.util.Arrays;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Measures how long each tick takes, and logs a summary every ten seconds.
 * A tick must finish in 16.7 milliseconds, or the game slows down. Only the game loop uses it.
 */
final class TickTimer {
    private static final Logger log = LoggerFactory.getLogger(TickTimer.class);
    private static final double NANOS_PER_MILLISECOND = 1_000_000;

    private final long[] times = new long[10 * Room.TICKS_PER_SECOND];
    private int count;

    void add(long nanos, int rooms) {
        times[count++] = nanos;
        if (count < times.length) return;
        count = 0;
        if (rooms == 0) return;   // nothing is happening, so keep the log short

        // The slowest 1% matters more than the average, because players feel every late tick
        Arrays.sort(times);
        double average = Arrays.stream(times).average().orElse(0) / NANOS_PER_MILLISECOND;
        double slowest = times[times.length * 99 / 100] / NANOS_PER_MILLISECOND;
        log.info("Rooms: {}. Tick time: average {} ms, slowest 1% over {} ms",
            rooms, String.format("%.2f", average), String.format("%.2f", slowest));
    }
}
