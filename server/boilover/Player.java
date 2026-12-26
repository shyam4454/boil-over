package boilover;

/**
 * One kettle, for a person or a bot. Only the game loop may change it.
 * Connection threads may only add to inputs.
 */
final class Player {
    static final double WIDTH = 48;
    static final double HEIGHT = 48;

    /** The same as DELAY in client/snapshots.js. */
    private static final int DRAWING_DELAY = 6;

    /** How far back we remember where a kettle was, in ticks. A quarter of a second. */
    static final int PLACES_REMEMBERED = 15;

    final int id;
    final boolean isBot;
    final String name;

    /** A secret that only this browser knows. With it, a new connection gets its player back. Null for a bot. */
    final String key;

    /** Presses from the browser that are waiting for the game loop. */
    final InputQueue inputs = new InputQueue();

    // Changed by Movement
    double x = 400;
    double y = Kitchen.GROUND - HEIGHT;
    double vx, vy;
    double water = 100;
    boolean onGround = true;
    int facing = 1;       // -1 is left, 1 is right
    int reload;           // steps until the next shot is possible
    boolean shotFired;    // true if the last step fired a shot
    int microwaveWait;    // steps until it can go through a microwave again

    // Changed by Fight
    double kitchenWidth = Kitchen.SMALL_WIDTH;   // where the right wall is
    boolean isNew = true;   // has not been given a place in the kitchen yet
    int heat;             // a normal hit adds 2. A kettle that is too hot boils over.
    volatile int score;   // a connection thread reads it when the player comes back
    int respawnTicks;     // more than 0 while knocked out
    int safeTicks = Fight.SAFE_TICKS;
    Weapon weapon = Weapon.DROP;
    int weaponTicks;      // time left with a weapon from an item
    int weaponShots;      // shots left, for a weapon that gives only a few
    long firedByPress;    // the number of the press that fired last. See InputQueue.used()
    int shotsOfPress;     // how many shots that press has fired so far
    int burstLeft;        // shots of the last press that are still to come
    int burstTicks;       // until the next one
    int panBlocks;        // shots from the front that the pan can still send back
    int burnTicks;        // ticks until the stove can burn it again
    int frozenTicks;      // more than 0 while an ice cube holds it
    int flippedTicks;     // more than 0 while it lies on its lid after slipping on soap
    int bubbleTicks;      // more than 0 while it floats in a bubble
    int blindTicks;       // more than 0 while an egg covers its eyes
    int knockedOutBy;     // the id of the player who boiled it over, or 0 for the stove

    /** A message to the browser and back, in milliseconds. See screenDelay. */
    int pingMillis;

    // Where it was in the last ticks. The newest place is at newestPlace, and then it goes round.
    private final double[] pastX = new double[PLACES_REMEMBERED + 1];
    private final double[] pastY = new double[PLACES_REMEMBERED + 1];
    private int newestPlace;

    /** The buttons used in the last step. */
    int buttons;

    Player(int id) {
        this(id, false, "Player " + id);
    }

    Player(int id, boolean isBot, String name) {
        this(id, isBot, name, null);
    }

    Player(int id, boolean isBot, String name, String key) {
        this.id = id;
        this.isBot = isBot;
        this.name = name;
        this.key = key;
    }

    /** Uses the buttons for one step. A helpless kettle cannot use any of them, so it also cannot shoot. */
    void move() {
        if (isInBubble()) Movement.stepInBubble(this, buttons);
        else Movement.step(this, isHelpless() ? 0 : buttons);
        if (frozenTicks > 0) frozenTicks--;
        if (flippedTicks > 0) flippedTicks--;
        if (bubbleTicks > 0) bubbleTicks--;
    }

    /** Call this once for each tick, after it has moved. */
    void rememberPlace() {
        newestPlace = (newestPlace + 1) % pastX.length;
        pastX[newestPlace] = x;
        pastY[newestPlace] = y;
    }

    /** ticks must not be more than PLACES_REMEMBERED. */
    double xBefore(int ticks) {
        return pastX[Math.floorMod(newestPlace - ticks, pastX.length)];
    }

    double yBefore(int ticks) {
        return pastY[Math.floorMod(newestPlace - ticks, pastY.length)];
    }

    /**
     * How old the other kettles are on this player's screen, in ticks: the browser draws them late,
     * and the message also needs time. A bot has no screen.
     */
    int screenDelay() {
        if (isBot) return 0;
        long pingTicks = Math.round(pingMillis * Room.TICKS_PER_SECOND / 1000.0);
        return (int) Math.min(PLACES_REMEMBERED, DRAWING_DELAY + pingTicks);
    }

    boolean isInBubble() {
        return bubbleTicks > 0;
    }

    private boolean isHelpless() {
        return frozenTicks > 0 || flippedTicks > 0;
    }

    boolean isKnockedOut() {
        return respawnTicks > 0;
    }

    boolean isSafe() {
        return safeTicks > 0;
    }

    double centreX() {
        return x + WIDTH / 2;
    }

    double centreY() {
        return y + HEIGHT / 2;
    }
}
