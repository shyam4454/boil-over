package boilover;

/** One puff of hot steam that flies in a straight line. */
final class Shot {
    static final double RADIUS = 10;
    static final double SPEED = 800;
    private static final int LIFE_TICKS = 36;   // it flies 480 units, about a fifth of the kitchen

    final long id;
    final Player owner;
    final int direction;
    double x;
    final double y;
    private int ticksLeft = LIFE_TICKS;

    Shot(long id, Player owner) {
        this.id = id;
        this.owner = owner;
        this.direction = owner.facing;
        this.x = owner.centreX() + direction * Player.WIDTH / 2;
        this.y = owner.centreY();
    }

    void move() {
        x += direction * SPEED * Movement.DT;
        ticksLeft--;
    }

    /** True if it has flown far enough, or has hit something solid. */
    boolean isFinished() {
        return ticksLeft <= 0 || x < 0 || x > Kitchen.WORLD_WIDTH || hitsSolidThing();
    }

    boolean touches(Player player) {
        return x + RADIUS > player.x && x - RADIUS < player.x + Player.WIDTH
            && y + RADIUS > player.y && y - RADIUS < player.y + Player.HEIGHT;
    }

    private boolean hitsSolidThing() {
        for (Kitchen.Platform p : Kitchen.PLATFORMS) {
            if (p.solid() && x > p.x() && x < p.x() + p.w() && y > p.y() && y < p.y() + p.h()) return true;
        }
        return false;
    }
}
