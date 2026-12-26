package boilover;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.TimeUnit;

/**
 * One browser, as the game sees it: a place to put messages, and how long they take.
 *
 * The game loop must never wait for a slow browser. It only puts messages in this outbox,
 * and PlaySocket sends them from another thread.
 *
 * To measure the delay, the game loop asks a question that is 0 or 1, and the browser repeats it
 * with its buttons. A WebSocket ping would be simpler, but some hosts do not pass it to the browser.
 */
final class Connection {
    /** World messages arrive 20 times a second, so this is one second of them. */
    static final int OUTBOX_SIZE = 20;

    static final int LONGEST_PING_MILLIS = 1000;

    private final BlockingQueue<OutgoingMessage> outbox = new ArrayBlockingQueue<>(OUTBOX_SIZE);

    // The game loop asks and a connection thread hears the answer, so these methods are synchronized
    private boolean isWaiting;
    private int question;
    private int lastAnswer;
    private long askedAt;
    private int pingMillis;

    /** Never waits. If the browser is too slow, the oldest message is dropped. */
    void send(OutgoingMessage message) {
        while (!outbox.offer(message)) outbox.poll();
    }

    /** Waits until there is a message to send. */
    OutgoingMessage takeMessage() throws InterruptedException {
        return outbox.take();
    }

    /** Call this when a world message carries a new question. */
    synchronized void ask(int newQuestion, long now) {
        // A very slow browser may still be giving this answer to an old question. Then we could not tell them apart.
        if (isWaiting || lastAnswer == newQuestion) return;
        isWaiting = true;
        question = newQuestion;
        askedAt = now;
    }

    /** The browser repeats its newest question in every message, so only the first correct one counts. */
    synchronized void answer(int newAnswer, long now) {
        lastAnswer = newAnswer;
        if (!isWaiting || newAnswer != question) return;
        isWaiting = false;
        pingMillis = (int) Math.min(LONGEST_PING_MILLIS, TimeUnit.NANOSECONDS.toMillis(now - askedAt));
    }

    /** A message to the browser and back. 0 until the first answer. */
    synchronized int pingMillis() {
        return pingMillis;
    }
}
