package boilover;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/** Moves every room forward 60 times a second, always on the same thread. */
@Component
class GameLoop {
    private static final Logger log = LoggerFactory.getLogger(GameLoop.class);
    private static final long NANOS_PER_TICK = TimeUnit.SECONDS.toNanos(1) / Room.TICKS_PER_SECOND;

    private final Rooms rooms;
    private final Runnable stopServer;
    private final ScheduledExecutorService executor = Executors.newSingleThreadScheduledExecutor();

    @Autowired
    GameLoop(Rooms rooms) {
        this(rooms, () -> System.exit(1));
    }

    /** Tests pass their own stopServer. */
    GameLoop(Rooms rooms, Runnable stopServer) {
        this.rooms = rooms;
        this.stopServer = stopServer;
    }

    @PostConstruct
    void start() {
        executor.scheduleAtFixedRate(this::tick, 0, NANOS_PER_TICK, TimeUnit.NANOSECONDS);
    }

    /**
     * Rooms already handles a mistake in one room. What arrives here is worse, for example no memory left.
     * Java would then stop calling us without a word, and every game would stand still for ever.
     * So we stop the whole server, and the hosting company starts a fresh one.
     */
    private void tick() {
        try {
            rooms.tick();
        } catch (Throwable e) {
            log.error("The game loop cannot go on. The server stops now", e);
            stopServer.run();
            throw e;   // no more ticks
        }
    }

    @PreDestroy
    void stop() {
        executor.shutdown();
    }
}
