package boilover;

/**
 * How hard a round is. The first round of a room is level 1, and each round goes up one level until the last one.
 * It is the same for every player. BotLevel makes the bots better with the same levels.
 */
enum Difficulty {
    LEVEL_1(10, 1.0, 1.0),
    LEVEL_2(8, 1.1, 0.8),
    LEVEL_3(7, 1.2, 0.6),
    LEVEL_4(6, 1.3, 0.45),
    LEVEL_5(5, 1.4, 0.3);

    /** How long the stove stays off before the next warning. */
    final int stoveOffTicks;

    /** Flying uses the normal amount of water times this. */
    final double waterUse;

    /** The part of the water and ice items that stay. The others become soda cans. */
    final double helpChance;

    Difficulty(int stoveOffSeconds, double waterUse, double helpChance) {
        this.stoveOffTicks = stoveOffSeconds * Room.TICKS_PER_SECOND;
        this.waterUse = waterUse;
        this.helpChance = helpChance;
    }

    /** From 1. */
    int level() {
        return ordinal() + 1;
    }

    Difficulty next() {
        return values()[Math.min(ordinal() + 1, values().length - 1)];
    }
}
