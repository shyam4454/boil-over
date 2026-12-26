package boilover;

/** How well the bots of a room play. The browser chooses one when it creates the room. They get better each round. */
enum BotLevel {
    NONE(0, 0, 0, 0),
    EASY(30, 0.15, 3, 5),
    NORMAL(12, 0.6, 2, 3);

    private static final double FASTER_EACH_LEVEL = 0.1;
    private static final double MORE_SHOTS_EACH_LEVEL = 0.15;   // of the chances that it did not take before

    private final int thinkTicks;
    private final double shootChance;
    private final int fetchesItemsFrom;   // the first level at which it does this
    private final int dodgesFrom;

    BotLevel(int thinkTicks, double shootChance, int fetchesItemsFrom, int dodgesFrom) {
        this.thinkTicks = thinkTicks;
        this.shootChance = shootChance;
        this.fetchesItemsFrom = fetchesItemsFrom;
        this.dodgesFrom = dodgesFrom;
    }

    /** Ticks between two decisions. 12 is one fifth of a second, like a person's reaction. */
    int thinkTicks(int level) {
        return (int) Math.round(thinkTicks * (1 - FASTER_EACH_LEVEL * (level - 1)));
    }

    /** The chance that it fires, each time it decides. It then holds the button until the next decision. */
    double shootChance(int level) {
        return shootChance + (1 - shootChance) * MORE_SHOTS_EACH_LEVEL * (level - 1);
    }

    boolean fetchesItems(int level) {
        return level >= fetchesItemsFrom;
    }

    boolean dodges(int level) {
        return level >= dodgesFrom;
    }
}
