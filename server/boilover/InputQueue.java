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
    /**
     * After a pause on the internet, late presses arrive together. With fewer places we would drop some, and the
     * kettle would jump back on the screen. With more, this player would appear late to everyone else.
     */
    static final int LIMIT = 8;

    /** After half a second without a press, the browser has probably lost its connection. */
    static final int LONGEST_REPEAT = Room.TICKS_PER_SECOND / 2;

    private final ArrayDeque<Integer> waiting = new ArrayDeque<>();
    private int lastButtons;
    private int droppedSwitch;   // Fight.SWITCH or 0
    private int missed;   // how many times in a row no press had arrived
    private long used;

    /**
     * Adds the newest press. If there are too many, the oldest is dropped. A tap on the switch button is short,
     * so all of it could be dropped after a short freeze of the browser. We remember it for the next tick.
     */
    synchronized void add(int buttons) {
        if (waiting.size() == LIMIT) droppedSwitch = next() & Fight.SWITCH;   // next() also returns an earlier one
        waiting.addLast(buttons);
    }

    /**
     * Takes the oldest press. If none has arrived in time, the player is probably still holding the last one.
     * After a longer silence we let go of every button, so that a lost player does not keep flying and shooting.
     */
    synchronized int next() {
        if (!waiting.isEmpty()) {
            lastButtons = waiting.removeFirst();
            used++;
            missed = 0;
        } else if (++missed > LONGEST_REPEAT) {
            lastButtons = 0;
        }
        int buttons = lastButtons | droppedSwitch;
        droppedSwitch = 0;
        return buttons;
    }

    /** How many presses have been used or dropped. The browser needs this to know which ones are left. */
    synchronized long used() {
        return used;
    }
}
