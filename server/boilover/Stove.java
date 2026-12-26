package boilover;

/** The hobs. They heat up together again and again, always with a warning first. */
final class Stove {
    /** client/stove.js uses the same names, in small letters. */
    enum State { OFF, WARNING, HOT }

    static final int WARNING_TICKS = 2 * Room.TICKS_PER_SECOND;
    static final int HOT_TICKS = 3 * Room.TICKS_PER_SECOND;
    private static final double TOUCH_HEIGHT = 12;   // feet this close to the worktop get burned

    private int offTicks = Difficulty.LEVEL_1.stoveOffTicks;
    private int ticks;

    /** Call this once for each tick. */
    void step() {
        ticks = (ticks + 1) % (offTicks + WARNING_TICKS + HOT_TICKS);
    }

    void restart(Difficulty difficulty) {
        offTicks = difficulty.stoveOffTicks;
        ticks = 0;
    }

    State state() {
        if (ticks < offTicks) return State.OFF;
        if (ticks < offTicks + WARNING_TICKS) return State.WARNING;
        return State.HOT;
    }

    boolean burns(Player player) {
        return state() == State.HOT && isAboveHob(player)
            && player.y + Player.HEIGHT > Kitchen.GROUND - TOUCH_HEIGHT;
    }

    static boolean isAboveHob(Player player) {
        for (double hob : Kitchen.HOBS) {
            if (player.centreX() > hob && player.centreX() < hob + Kitchen.HOB_WIDTH) return true;
        }
        return false;
    }
}
