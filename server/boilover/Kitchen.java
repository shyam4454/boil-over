package boilover;

import java.util.List;

/** The shelves, fridge and taps. Must match client/movement.js. */
public final class Kitchen {
    /** With the old kitchen on the right. It is open only when many people play. See Fight. */
    static final double WORLD_WIDTH = 5120;
    static final double SMALL_WIDTH = 3840;
    static final double GROUND = 620;

    /** You can fly up through a platform that is not solid. */
    record Platform(double x, double y, double w, double h, boolean solid) {}

    /** Fly into the side of one and you come out of the other. They are not solid, so nobody gets stuck at a closed one. */
    static final List<Platform> MICROWAVES = List.of(
        new Platform(820, 500, 170, 120, false),
        new Platform(2960, 500, 170, 120, false));

    static final Platform FRIDGE = new Platform(1200, 430, 96, 190, true);

    static final List<Platform> PLATFORMS = List.of(
        new Platform(0, GROUND, WORLD_WIDTH, 100, true),   // worktop
        new Platform(60, 306, 320, 20, false),             // shelf
        new Platform(858, 262, 350, 20, false),            // shelf
        new Platform(486, 414, 316, 13, false),            // pan rail
        FRIDGE,
        new Platform(1380, 306, 320, 20, false),           // shelf
        new Platform(1400, 470, 290, 16, false),           // picture shelf
        new Platform(1766, 414, 316, 13, false),           // pan rail
        new Platform(2150, 262, 350, 20, false),           // shelf
        new Platform(2620, 420, 300, 13, false),           // pan rail in the breakfast corner
        MICROWAVES.get(0),
        MICROWAVES.get(1),
        new Platform(3180, 330, 300, 20, false),           // shelf
        new Platform(3240, 170, 200, 20, false),           // high shelf
        new Platform(3560, 250, 230, 20, false),           // shelf
        // From here on: the old kitchen
        new Platform(3960, 300, 300, 20, false),           // shelf
        new Platform(4300, 420, 316, 13, false),           // pan rail
        new Platform(4430, 190, 220, 20, false),           // high shelf
        new Platform(4650, 520, 96, 100, true),            // wooden crate
        new Platform(4700, 330, 320, 20, false));          // shelf

    /** A glass jar. x is its left side and y is the shelf below it. */
    record Jar(double x, double y) {}

    static final List<Jar> JARS = List.of(
        new Jar(84, 306), new Jar(136, 306), new Jar(318, 306),
        new Jar(1404, 306), new Jar(1620, 306),
        new Jar(2176, 262), new Jar(2228, 262),
        new Jar(3200, 330), new Jar(3252, 330), new Jar(3580, 250),
        new Jar(3984, 300), new Jar(4036, 300), new Jar(4724, 330), new Jar(4950, 330));

    static final double[] TAPS = {150, 2400, 3620, 4800};

    /** The left side of each hob on the worktop. */
    static final double[] HOBS = {560, 1840, 3270, 4200};
    static final double HOB_WIDTH = 210;

    private Kitchen() {}
}
