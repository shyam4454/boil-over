package boilover;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.springframework.stereotype.Component;

/** Moves every room forward 60 times a second, always on the same thread. */
@Component
class GameLoop {
    private static final long NANOS_PER_TICK = TimeUnit.SECONDS.toNanos(1) / Room.TICKS_PER_SECOND;

    private final Rooms rooms;
    private final ScheduledExecutorService executor = Executors.newSingleThreadScheduledExecutor();

    GameLoop(Rooms rooms) {
        this.rooms = rooms;
    }

    @PostConstruct
    void start() {
        executor.scheduleAtFixedRate(rooms::tick, 0, NANOS_PER_TICK, TimeUnit.NANOSECONDS);
    }

    @PreDestroy
    void stop() {
        executor.shutdown();
    }
}
