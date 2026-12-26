package boilover;

/**
 * What one press of the shoot button fires. All weapons use the same water and the same reload time,
 * because the browser predicts those two. The browser also draws its own shots at once, so the values
 * for flying are in client/weapons.js too. Only the server decides what a shot hits.
 */
enum Weapon {
    /** The one that everybody starts with. */
    DROP(800, 10, 36, 2, 250, 0, false, 1, 0),

    /** Three small drops that spread out. Easy to hit with from close by. */
    TRIPLE(800, 10, 36, 2, 250, 0, false, 1, -180, 0, 180),

    /** Slow and large. It counts as two hits and pushes hard. */
    HEAVY(430, 24, 66, 4, 520, 0, false, 1, 0),

    /** Falls, and bounces off shelves and the worktop. Good against somebody below you. */
    BOUNCY(520, 13, 130, 2, 250, 1100, true, 1, -160),

    /** Thin and very fast. It reaches across a screen. */
    JET(1700, 7, 40, 2, 180, 0, false, 1, 0),

    /** Three peas, one after another. Each one is only half a hit. */
    PEAS(900, 7, 40, 1, 90, 0, false, 3, 0),

    /** Two slices that fly up and come down in front of you, so they go over things. */
    TOAST(420, 15, 100, 2, 300, 1300, false, 1, -700, -480),

    /** The ice cube from the fridge. It does not heat. It freezes, and there is only one of it. See Fight. */
    FREEZE(700, 13, 44, 0, 120, 0, false, 1, 0);

    /** Between two shots of one burst. */
    static final int TICKS_IN_BURST = 5;

    final double speed;      // units a second
    final double radius;
    final int lifeTicks;
    final int heat;          // a normal hit is 2. See Fight.
    final double push;
    final double gravity;    // 0 flies straight
    final boolean bounces;
    final int burst;         // how many times one press fires

    /** One shot for each number. The number is its first speed, up (less than 0) or down. */
    final double[] startSpeedsY;

    Weapon(
        double speed, double radius, int lifeTicks, int heat, double push,
        double gravity, boolean bounces, int burst, double... startSpeedsY
    ) {
        this.speed = speed;
        this.radius = radius;
        this.lifeTicks = lifeTicks;
        this.heat = heat;
        this.push = push;
        this.gravity = gravity;
        this.bounces = bounces;
        this.burst = burst;
        this.startSpeedsY = startSpeedsY;
    }
}
