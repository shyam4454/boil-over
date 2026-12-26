package boilover;

/**
 * Stops one browser from sending too many messages.
 *
 * It works like a bucket of tokens. Each message takes one token, and the bucket slowly fills again.
 * A short burst is fine because the bucket starts full, but sending too fast for long empties it.
 * Only the thread that handles this browser's messages uses it, so it needs no lock.
 */
final class MessageLimit {
    private static final double NANOS_PER_SECOND = 1_000_000_000;

    private final double tokensPerSecond;
    private final double capacity;
    private double tokens;
    private long lastTime;

    /** Times are in nanoseconds, from System.nanoTime(). Passing them in makes this easy to test. */
    MessageLimit(double tokensPerSecond, double capacity, long now) {
        this.tokensPerSecond = tokensPerSecond;
        this.capacity = capacity;
        this.tokens = capacity;
        this.lastTime = now;
    }

    /** Returns false if this message is one too many. */
    boolean allow(long now) {
        double seconds = (now - lastTime) / NANOS_PER_SECOND;
        lastTime = now;
        tokens = Math.min(capacity, tokens + seconds * tokensPerSecond);
        if (tokens < 1) return false;
        tokens--;
        return true;
    }
}
