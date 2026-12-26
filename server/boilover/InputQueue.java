package boilover;

import java.util.ArrayDeque;

/**
 * The button presses of one player that the game loop has not used yet.
 *
 * The browser sends one press for each of its steps, and the game loop uses one for each tick.
 * The connection thread adds and the game loop takes, so every method is synchronized.
 * None of them waits for anything, so neither thread can hold up the other for long.
 */
final class InputQueue {
    /** 6 presses are 0.1 seconds. More would make this player appear late to everyone else. */
    static final int LIMIT = 6;

    private final ArrayDeque<Integer> waiting = new ArrayDeque<>();
    private int lastButtons;
    private long used;

    /** Adds the newest press. If there are too many, the oldest is dropped. */
    synchronized void add(int buttons) {
        if (waiting.size() == LIMIT) next();
        waiting.addLast(buttons);
    }

    /** Takes the oldest press. If none has arrived in time, the player is still holding the last one. */
    synchronized int next() {
        if (!waiting.isEmpty()) {
            lastButtons = waiting.removeFirst();
            used++;
        }
        return lastButtons;
    }

    /** How many presses have been used or dropped. The browser needs this to know which ones are left. */
    synchronized long used() {
        return used;
    }
}
