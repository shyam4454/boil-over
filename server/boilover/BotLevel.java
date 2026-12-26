package boilover;

/** How well the bots of a room play. The browser chooses one when it creates the room. */
enum BotLevel {
    NONE(0, 0),
    EASY(30, 0.15),
    NORMAL(12, 0.6);

    /** Ticks between two decisions. 12 is one fifth of a second, like a person's reaction. */
    final int thinkTicks;

    /** The chance that it fires, each time it decides. It then holds the button until the next decision. */
    final double shootChance;

    BotLevel(int thinkTicks, double shootChance) {
        this.thinkTicks = thinkTicks;
        this.shootChance = shootChance;
    }
}
