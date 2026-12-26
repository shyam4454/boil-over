package boilover;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;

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

    /** Never waits. If the browser is too slow, the oldest message is dropped. */
    void send(String text) {
        while (!outbox.offer(text)) outbox.poll();
    }

    /** Waits until there is a message to send. */
    String takeMessage() throws InterruptedException {
        return outbox.take();
    }
}
