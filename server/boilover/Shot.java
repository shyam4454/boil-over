package boilover;

/** One flying shot. The weapon decides how it moves. */
final class Shot {
    // The drawn body of a kettle is a little smaller than the space that it needs to stand
    private static final double BODY_MARGIN = 4;
    private static final double BUBBLE_RADIUS = 44;           // these two are for the bubble around a kettle
    private static final double BUBBLE_MIDDLE_ABOVE = 4;
    private static final double LONGEST_MOVE = 300;   // farther than any kettle flies in PLACES_REMEMBERED ticks
    private static final int TICKS_TO_ARM = Room.TICKS_PER_SECOND;
    private static final double SPEED_AFTER_BOUNCE = 0.85;
    private static final double SPEED_AFTER_SLIDING = 0.92;   // what is left after each tick on the ground

    final long id;
    Player owner;     // changes when a lid sends the shot back
    final Weapon weapon;
    final long press;   // the browser uses these two to find its own copy of this shot
    final PressDamage damage;   // the other shots of the same press share it
    final int part;     // 0 for the first shot of the press
    int direction;
    double x;
    double y;
    private final double kitchenWidth;
    private double speed;
    private double vy;
    private boolean misfired;
    private boolean hasLanded;
    private int ticksSinceLanding;
    private int ticksLeft;

    /**
     * The shooter aims at kettles that are drawn a little in the past. We look at the same moment,
     * so that a shot that touches a kettle on the shooter's screen also hits it here.
     */
    private int ticksBack;

    // Set when it hits a kettle
    private Player target;
    private double targetMovedX;
    private double targetMovedY;

    Shot(long id, Player owner, Weapon weapon, double vy) {
        this.id = id;
        this.owner = owner;
        this.weapon = weapon;
        this.press = owner.firedByPress;
        this.damage = owner.pressDamage;
        this.part = owner.shotsOfPress++;
        this.direction = owner.facing;
        this.x = owner.centreX() + direction * Player.WIDTH / 2;
        this.y = owner.centreY();
        this.kitchenWidth = owner.kitchenWidth;
        this.speed = weapon.speed;
        this.vy = vy;
        this.ticksLeft = weapon.lifeTicks;
        this.ticksBack = owner.screenDelay();
    }

    void move() {
        double bottomBefore = y + weapon.radius;
        double xBefore = x;
        x += direction * speed * Movement.DT;
        // Something that you put on the ground stops at a wall. Everything else breaks there.
        if (weapon.landing == Weapon.Landing.SLIDES && (isOutside() || hitsSolidThing())) {
            x = xBefore;
            speed = 0;
        }
        vy += weapon.gravity * Movement.DT;
        y += vy * Movement.DT;
        if (weapon.landing != Weapon.Landing.STOPS && vy > 0) land(bottomBefore);
        if (hasLanded) ticksSinceLanding++;
        ticksLeft--;
    }

    /** A soda can that has been on the ground for a moment. Its owner has time to get away. */
    boolean isArmed() {
        return weapon == Weapon.SODA && ticksSinceLanding >= TICKS_TO_ARM;
    }

    boolean isNear(Player player, double distance) {
        return Math.hypot(player.centreX() - x, player.centreY() - y) < distance;
    }

    /** The shooter cannot see, so the shot leaves at a wrong angle and sometimes backwards. */
    void misfire(boolean isBackwards, double extraSpeedY) {
        misfired = true;
        vy += extraSpeedY;
        if (!isBackwards) return;
        direction = -direction;
        x = owner.centreX() + direction * Player.WIDTH / 2;
    }

    boolean hasMisfired() {
        return misfired;
    }

    /** The browser then knows that the can has burst, and not only disappeared. */
    void rememberBlast(Player trigger) {
        target = trigger;
    }

    private boolean isOutside() {
        return x < 0 || x > kitchenWidth;
    }

    /** True if it has flown far enough, or has hit something solid. */
    boolean isFinished() {
        return ticksLeft <= 0 || isOutside() || hitsSolidThing();
    }

    /** True if the round shot touches this box. */
    boolean touchesBox(double left, double top, double width, double height) {
        double nearestX = Math.clamp(x, left, left + width);
        double nearestY = Math.clamp(y, top, top + height);
        return Math.hypot(x - nearestX, y - nearestY) < weapon.radius;
    }

    /** True if the round shot touches the body, or the bubble around it. client/own-shots.js does the same. */
    boolean touches(Player player) {
        double left = player.xBefore(ticksBack);
        double top = player.yBefore(ticksBack);
        if (player.isInBubble()) {
            double middleX = left + Player.WIDTH / 2;
            double middleY = top + Player.HEIGHT / 2 - BUBBLE_MIDDLE_ABOVE;
            return Math.hypot(x - middleX, y - middleY) < weapon.radius + BUBBLE_RADIUS;
        }
        return touchesBox(left + BODY_MARGIN, top + BODY_MARGIN, Player.WIDTH - 2 * BODY_MARGIN, Player.HEIGHT - BODY_MARGIN);
    }

    /** Smaller for a kettle that this shot reaches earlier. */
    double distanceTo(Player player) {
        return direction * player.xBefore(ticksBack);
    }

    void rememberHit(Player player) {
        target = player;
        boolean wentThroughMicrowave = Math.abs(player.xBefore(0) - player.xBefore(ticksBack)) > LONGEST_MOVE;
        if (wentThroughMicrowave) return;   // the shot ends where the shooter saw it
        targetMovedX = player.xBefore(0) - player.xBefore(ticksBack);
        targetMovedY = player.yBefore(0) - player.yBefore(ticksBack);
    }

    /** The id of the kettle that it hit, or 0. */
    int hitId() {
        return target == null ? 0 : target.id;
    }

    /** How far the target went between the moment that the shooter saw and the real one. */
    double targetMovedX() {
        return targetMovedX;
    }

    double targetMovedY() {
        return targetMovedY;
    }

    /** A pot lid sends it back. From now on it belongs to the player with the lid. */
    void sendBack(Player blocker) {
        owner = blocker;
        direction = -direction;
        x = blocker.centreX() + direction * (Player.WIDTH / 2 + weapon.radius);
        ticksLeft = weapon.lifeTicks;
        ticksBack = 0;   // nobody aimed this one
    }

    /** Something that lies on the ground is no longer flying at anybody, so a lid cannot stop it. */
    boolean hasLanded() {
        return hasLanded;
    }

    /** Bounces or slides if it has just fallen through the top of something. */
    private void land(double bottomBefore) {
        for (Kitchen.Platform p : Kitchen.PLATFORMS) {
            boolean isAbove = x > p.x() && x < p.x() + p.w();
            boolean passedTop = bottomBefore <= p.y() && y + weapon.radius > p.y();
            if (!isAbove || !passedTop) continue;
            y = p.y() - weapon.radius;
            if (weapon.landing == Weapon.Landing.BOUNCES) {
                vy = -vy * SPEED_AFTER_BOUNCE;
            } else {
                vy = 0;
                speed *= SPEED_AFTER_SLIDING;
                hasLanded = true;
            }
            return;
        }
    }

    private boolean hitsSolidThing() {
        for (Kitchen.Platform p : Kitchen.PLATFORMS) {
            if (p.solid() && x > p.x() && x < p.x() + p.w() && y > p.y() && y < p.y() + p.h()) return true;
        }
        return false;
    }
}
