package boilover;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;

class GameLoopTest {
    @Test
    void aSeriousErrorStopsTheServerInsteadOfFreezingEveryGame() throws InterruptedException {
        Limits limits = new Limits(5, 5, Duration.ofMinutes(1), 6, 90, 240, Duration.ofSeconds(10));
        Rooms broken = new Rooms(limits) {
            @Override
            void tick() {
                throw new OutOfMemoryError("only a test");
            }
        };
        CountDownLatch stopped = new CountDownLatch(1);
        GameLoop loop = new GameLoop(broken, stopped::countDown);
        loop.start();
        assertTrue(stopped.await(5, TimeUnit.SECONDS));
        loop.stop();
    }
}
