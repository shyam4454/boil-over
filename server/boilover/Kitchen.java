package boilover;

import java.util.List;

/** The shelves, fridge and taps. Must match client/movement.js. */
public final class Kitchen {
    static final double WORLD_WIDTH = 3840;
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
        new Platform(1400, 470, 290, 16, false),           // picture shelf
        new Platform(1766, 414, 316, 13, false),           // pan rail
        new Platform(2150, 262, 350, 20, false),           // shelf
        new Platform(2620, 420, 300, 13, false),           // pan rail in the breakfast corner
        new Platform(2960, 500, 170, 120, true),           // microwave
        new Platform(3180, 330, 300, 20, false),           // shelf
        new Platform(3240, 170, 200, 20, false),           // high shelf
        new Platform(3560, 250, 230, 20, false));          // shelf

    static final double[] TAPS = {150, 2400, 3620};

    /** The left side of each hob on the worktop. */
    static final double[] HOBS = {560, 1840, 3270};
    static final double HOB_WIDTH = 210;

    private Kitchen() {}
}
