package boilover;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * One kettle, for a person or a bot. Only the game loop may change it.
 * Connection threads may only add to inputs.
 */
final class Player {
    static final double WIDTH = 48;
    static final double HEIGHT = 48;

    /** Special weapons that one player can carry, with the one in hand. */
    static final int MOST_WEAPONS = 3;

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

    // Changed by Fight and Items
    double waterUse = 1;  // flying uses the normal amount of water times this. See Difficulty.
    double kitchenWidth = Kitchen.SMALL_WIDTH;   // where the right wall is
    boolean isNew = true;   // has not been given a place in the kitchen yet
    int heat;             // a normal hit adds 2. A kettle that is too hot boils over.
    volatile int score;   // a connection thread reads it when the player comes back
    int respawnTicks;     // more than 0 while knocked out
    int safeTicks = Fight.SAFE_TICKS;
    Weapon weapon = Weapon.DROP;
    int weaponTicks;      // time left with the weapon in hand. The others wait.
    int weaponShots;      // shots left, for a weapon that gives only a few
    long firedByPress;    // the number of the press that fired last. See InputQueue.used()
    int shotsOfPress;     // how many shots that press has fired so far
    PressDamage pressDamage = new PressDamage();   // of the last press
    boolean wasSwitching; // held the switch button in the last tick
    int burstLeft;        // shots of the last press that are still to come
    int burstTicks;       // until the next one
    int lidBlocks;        // shots from the front that the lid can still send back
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

    /** Special weapons that are not in hand, oldest first. The normal shot is always there, so it is not in here. */
    private final Map<Weapon, StoredWeapon> storedWeapons = new LinkedHashMap<>();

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

    /** Puts a new weapon in hand. If there is no space, it takes the place of the one in hand, or else the oldest. */
    void takeWeapon(Weapon newWeapon, int ticks, int shots) {
        storedWeapons.remove(newWeapon);   // the same one again only gets its time and shots back
        boolean hasSpace = storedWeapons.size() < MOST_WEAPONS - 1;
        if (weapon != newWeapon && hasSpace) storeWeaponInHand();
        if (storedWeapons.size() == MOST_WEAPONS) storedWeapons.remove(storedWeapons.keySet().iterator().next());
        hold(newWeapon, ticks, shots);
    }

    /** Goes round through everything that it carries, in the order of Weapon. client/weapon-bag.js does the same. */
    void switchWeapon() {
        if (storedWeapons.isEmpty() && weapon == Weapon.DROP) return;
        storeWeaponInHand();
        Weapon next = storedWeapons.keySet().stream()
            .filter(other -> other.ordinal() > weapon.ordinal())
            .min(Comparator.naturalOrder()).orElse(Weapon.DROP);
        if (next == Weapon.DROP) {
            useNormalShot();
            return;
        }
        StoredWeapon stored = storedWeapons.remove(next);
        hold(next, stored.ticks(), stored.shots());
    }

    private void storeWeaponInHand() {
        if (weapon != Weapon.DROP) storedWeapons.put(weapon, new StoredWeapon(weapon, weaponTicks, weaponShots));
    }

    private void hold(Weapon newWeapon, int ticks, int shots) {
        weapon = newWeapon;
        weaponTicks = ticks;
        weaponShots = shots;
        burstLeft = 0;   // the rest of a burst belongs to the old weapon
    }

    void useNormalShot() {
        hold(Weapon.DROP, 0, 0);
    }

    void loseAllWeapons() {
        storedWeapons.clear();
        useNormalShot();
    }

    List<StoredWeapon> storedWeapons() {
        return List.copyOf(storedWeapons.values());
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
