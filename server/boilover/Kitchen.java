package boilover;

import java.util.List;

/** The shelves, fridge and taps. Must match client/movement.js. */
public final class Kitchen {
    static final double WORLD_WIDTH = 2560;
    static final double GROUND = 620;

    /** You can fly up through a platform that is not solid. */
    record Platform(double x, double y, double w, double h, boolean solid) {}

    static final List<Platform> PLATFORMS = List.of(
        new Platform(0, GROUND, WORLD_WIDTH, 100, true),   // worktop
        new Platform(60, 306, 320, 20, false),             // shelf
        new Platform(858, 262, 350, 20, false),            // shelf
        new Platform(486, 414, 316, 13, false),            // pan rail
        new Platform(1200, 430, 96, 190, true),            // fridge
        new Platform(1380, 306, 320, 20, false),           // shelf
        new Platform(1766, 414, 316, 13, false),           // pan rail
        new Platform(2150, 262, 350, 20, false));          // shelf

    static final double[] TAPS = {150, 2400};

    private Kitchen() {}
}
