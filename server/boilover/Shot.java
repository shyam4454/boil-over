package boilover;

/** One flying shot. The weapon decides how it moves. */
final class Shot {
    private static final double SPEED_AFTER_BOUNCE = 0.85;
    private static final double SPEED_AFTER_SLIDING = 0.92;   // what is left after each tick on the ground

    final long id;
    Player owner;     // changes when a pan sends the shot back
    final Weapon weapon;
    final long press;   // the browser uses these two to find its own copy of this shot
    final int part;     // 0 for the first shot of the press
    int direction;
    double x;
    double y;
    private double speed;
    private double vy;
    private boolean hasLanded;
    private int ticksLeft;

    Shot(long id, Player owner, Weapon weapon, double vy) {
        this.id = id;
        this.owner = owner;
        this.weapon = weapon;
        this.press = owner.firedByPress;
        this.part = owner.shotsOfPress++;
        this.direction = owner.facing;
        this.x = owner.centreX() + direction * Player.WIDTH / 2;
        this.y = owner.centreY();
        this.speed = weapon.speed;
        this.vy = vy;
        this.ticksLeft = weapon.lifeTicks;
    }

    void move() {
        double bottomBefore = y + weapon.radius;
        x += direction * speed * Movement.DT;
        vy += weapon.gravity * Movement.DT;
        y += vy * Movement.DT;
        if (weapon.landing != Weapon.Landing.STOPS && vy > 0) land(bottomBefore);
        ticksLeft--;
    }

    /** True if it has flown far enough, or has hit something solid. */
    boolean isFinished() {
        return ticksLeft <= 0 || x < 0 || x > Kitchen.WORLD_WIDTH || hitsSolidThing();
    }

    boolean touches(Player player) {
        double radius = weapon.radius;
        return x + radius > player.x && x - radius < player.x + Player.WIDTH
            && y + radius > player.y && y - radius < player.y + Player.HEIGHT;
    }

    /** A pan sends it back. From now on it belongs to the player with the pan. */
    void sendBack(Player blocker) {
        owner = blocker;
        direction = -direction;
        x = blocker.centreX() + direction * (Player.WIDTH / 2 + weapon.radius);
        ticksLeft = weapon.lifeTicks;
    }

    /** Something that lies on the ground is no longer flying at anybody, so a pan cannot stop it. */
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
