package boilover;

/**
 * What one press of the shoot button fires. All weapons use the same water and the same reload time,
 * because the browser predicts those two. The browser also draws its own shots at once, so the values
 * for flying are in client/weapons.js too. Only the server decides what a shot hits.
 */
enum Weapon {
    /** The one that everybody starts with. */
    DROP(800, 10, 36, 2, 250, 0, Landing.STOPS, 1, 0),

    /** Three small drops that spread out. Easy to hit with from close by. */
    TRIPLE(800, 10, 36, 2, 250, 0, Landing.STOPS, 1, -180, 0, 180),

    /** Slow and large. It counts as two hits and pushes hard. */
    HEAVY(430, 24, 66, 4, 520, 0, Landing.STOPS, 1, 0),

    /** Falls, and bounces off shelves and the worktop. Good against somebody below you. */
    BOUNCY(520, 13, 130, 2, 250, 1100, Landing.BOUNCES, 1, -160),

    /** Thin and very fast. It reaches across a screen. */
    JET(1700, 7, 40, 2, 180, 0, Landing.STOPS, 1, 0),

    /** Three peas, one after another. Each one is only half a hit. */
    PEAS(900, 7, 40, 1, 90, 0, Landing.STOPS, 3, 0),

    /** A bunch of five grapes that spread out and fall. Each one is only half a hit, so come close. */
    GRAPES(760, 8, 46, 1, 80, 700, Landing.STOPS, 1, -330, -220, -110, 0, 110),

    /** Two slices, each one and a half hits. One flies low, and one flies high, over the things in its way. */
    TOAST(420, 15, 100, 3, 300, 1300, Landing.STOPS, 1, -700, -330),

    /** The ice cube from the fridge. It does not heat. It freezes, and there is only one of it. See Fight. */
    FREEZE(700, 13, 44, 0, 120, 0, Landing.STOPS, 1, 0),

    /** A bar of soap. It lies on the ground until an opponent slips on it. There is only one of it. See Fight. */
    SOAP(420, 14, 600, 1, 0, 1100, Landing.SLIDES, 1, -200),

    /** Traps a kettle in a bubble. It does no harm, but any other shot then boils that kettle over at once. See Fight. */
    BUBBLE(430, 20, 75, 0, 0, -100, Landing.STOPS, 1, 0),

    /** A soda can. It waits on the ground like a mine, and bursts when any kettle comes near, also its owner. See Fight. */
    SODA(260, 15, 1800, 6, 0, 1100, Landing.SLIDES, 1, -260),

    /** Two eggs. Each is only half a hit, but the egg covers the eyes, and then every shot goes a wrong way. See Fight. */
    EGG(620, 14, 90, 1, 90, 800, Landing.STOPS, 1, -230),

    /** Thumb tacks. The strongest weapon: fast, and each one counts as two hits. You have it only for a short time. */
    TACKS(1100, 9, 40, 4, 300, 0, Landing.STOPS, 1, 0);

    /** What a shot does when it falls on a shelf or the worktop. */
    enum Landing { STOPS, BOUNCES, SLIDES }

    /** Between two shots of one burst. */
    static final int TICKS_IN_BURST = 5;

    final double speed;      // units a second
    final double radius;
    final int lifeTicks;
    final int heat;          // a normal hit is 2. See Fight.
    final double push;
    final double gravity;    // 0 flies straight
    final Landing landing;
    final int burst;         // how many times one press fires

    /** One shot for each number. The number is its first speed, up (less than 0) or down. */
    final double[] startSpeedsY;

    /** How many shots one item gives, or 0 if only the time counts. */
    int shotsInItem() {
        return switch (this) {
            case FREEZE, SOAP, SODA -> 1;
            case BUBBLE, EGG -> 2;
            default -> 0;
        };
    }

    Weapon(
        double speed, double radius, int lifeTicks, int heat, double push,
        double gravity, Landing landing, int burst, double... startSpeedsY
    ) {
        this.speed = speed;
        this.radius = radius;
        this.lifeTicks = lifeTicks;
        this.heat = heat;
        this.push = push;
        this.gravity = gravity;
        this.landing = landing;
        this.burst = burst;
        this.startSpeedsY = startSpeedsY;
    }
}
