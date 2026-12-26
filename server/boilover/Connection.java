package boilover;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.TimeUnit;

/**
 * One browser, as the game sees it: a place to put messages.
 *
 * The game loop must never wait for a slow browser. It only puts messages in this outbox,
 * and PlaySocket sends them from another thread.
 */
final class Connection {
    /** World messages arrive 20 times a second, so this is one second of them. */
    static final int OUTBOX_SIZE = 20;

    private final BlockingQueue<String> outbox = new ArrayBlockingQueue<>(OUTBOX_SIZE);

    private static final long NANOS_BETWEEN_PINGS = TimeUnit.SECONDS.toNanos(2);
    private static final int LONGEST_PING_MILLIS = 1000;

    // The writer thread sends pings, a connection thread hears the answer, and the game loop reads the result
    private volatile boolean hasPlayedSincePing;
    private volatile long pingSentAt = System.nanoTime() - NANOS_BETWEEN_PINGS;
    private volatile boolean isWaitingForPong;
    private volatile int pingMillis;

    /** Never waits. If the browser is too slow, the oldest message is dropped. */
    void send(String text) {
        while (!outbox.offer(text)) outbox.poll();
    }

    /** Waits until there is a message to send. */
    String takeMessage() throws InterruptedException {
        return outbox.take();
    }

    /** The player has pressed or held something. */
    void buttonsArrived() {
        hasPlayedSincePing = true;
    }

    /**
     * True if it is time to measure again. Then the caller must send a ping.
     * We never ping a silent browser. Its automatic answer would look like a player who is still there.
     */
    boolean startPing(long now) {
        if (!hasPlayedSincePing || now - pingSentAt < NANOS_BETWEEN_PINGS) return false;
        hasPlayedSincePing = false;
        pingSentAt = now;
        isWaitingForPong = true;
        return true;
    }

    /** Every browser answers a ping by itself, without any code of ours. */
    void pongArrived(long now) {
        if (!isWaitingForPong) return;   // nobody asked
        isWaitingForPong = false;
        pingMillis = (int) Math.min(LONGEST_PING_MILLIS, TimeUnit.NANOSECONDS.toMillis(now - pingSentAt));
    }

    int pingMillis() {
        return pingMillis;
    }
}
