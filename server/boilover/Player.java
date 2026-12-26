package boilover;

/**
 * One kettle, for a person or a bot. Only the game loop may change it.
 * Connection threads may only add to inputs.
 */
final class Player {
    static final double WIDTH = 48;
    static final double HEIGHT = 48;

    final int id;
    final boolean isBot;
    final String name;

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

    // Changed by Fight
    boolean isNew = true;   // has not been given a place in the kitchen yet
    int heat;             // hits taken. A kettle that is too hot boils over.
    int score;
    int respawnTicks;     // more than 0 while knocked out
    int safeTicks = Fight.SAFE_TICKS;

    /** The buttons used in the last step. */
    int buttons;

    Player(int id) {
        this(id, false, "Player " + id);
    }

    Player(int id, boolean isBot, String name) {
        this.id = id;
        this.isBot = isBot;
        this.name = name;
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
