package boilover;

/**
 * Part 1: the flying rules, exactly the same as client/movement.js.
 * Keep every calculation in the same order as the JavaScript, or the last digits can differ.
 * Run the check after each change. It tells you the first step that differs.
 */
public final class Movement {
    // The numbers that decide how flying feels
    static final double POWER = 2600;
    static final double GRAVITY = 1500;
    static final double SPEED = 340;
    static final double TANK = 5;

    static final double DT = 1.0 / 60;   // 1 / 60 would be 0 in Java, because both are whole numbers

    static final double SHOT_WATER = 8;    // one shot uses this much of the same water that you fly with
    static final int RELOAD_STEPS = 20;    // one third of a second between shots

    // Inside a bubble there is no gravity, and you can only steer it slowly
    private static final double BUBBLE_PUSH = 700;
    private static final double BUBBLE_SLOWDOWN = 0.93;
    private static final double BUBBLE_RISE = 380;
    private static final double BUBBLE_BRAKE = 4;
    private static final double BUBBLE_CEILING = 60;   // a little below the real one, so that the whole bubble is visible

    private static final int MICROWAVE_WAIT = 300;   // steps until the same kettle can go through again: 5 seconds

    /** A little more than one step at top speed. Deeper than this, a kettle is already in front of the microwave. */
    private static final double DOOR_DEPTH = 8;

    static final int LEFT = 1, RIGHT = 2, FLY = 4, DOWN = 8, SHOOT = 16;

    private static final double MAX_FALL_SPEED = 620;
    private static final double MAX_RISE_SPEED = 480;
    private static final double FULL_TANK = 100;

    private Movement() {}

    /** Moves one player by one step. The order of these six parts matters. */
    static void step(Player p, int buttons) {
        updateSidewaysSpeed(p, buttons);

        // Decide this once: using the last drop of water must still count as flying in part 5
        boolean flying = (buttons & FLY) != 0 && p.water > 0;
        updateVerticalSpeed(p, flying);

        moveSideways(p);
        moveVertically(p, buttons);
        if (!flying) refillWater(p);
        shoot(p, buttons);
    }

    /** One step for a player who is trapped in a bubble. It floats up and waits at the ceiling. */
    static void stepInBubble(Player p, int buttons) {
        double acceleration = 0;
        if ((buttons & LEFT) != 0) acceleration -= BUBBLE_PUSH;
        if ((buttons & RIGHT) != 0) acceleration += BUBBLE_PUSH;
        p.vx = (p.vx + acceleration * DT) * BUBBLE_SLOWDOWN;
        double wantedVy = (BUBBLE_CEILING - p.y) * BUBBLE_BRAKE;   // slower and slower near the ceiling
        if (wantedVy < -BUBBLE_RISE) wantedVy = -BUBBLE_RISE;
        p.vy += (wantedVy - p.vy) * 0.1;

        moveSideways(p);
        moveVertically(p, buttons);

        p.shotFired = false;
        if (p.reload > 0) p.reload--;
        if (p.microwaveWait > 0) p.microwaveWait--;
    }

    // 1. Sideways speed
    private static void updateSidewaysSpeed(Player p, int buttons) {
        double push = SPEED * 8;
        double acceleration = 0;
        if ((buttons & LEFT) != 0) acceleration -= push;
        if ((buttons & RIGHT) != 0) acceleration += push;
        if (acceleration < 0) p.facing = -1;
        if (acceleration > 0) p.facing = 1;
        p.vx += acceleration * DT;

        // With no push, slow down: quickly on the ground, gently in the air
        if (acceleration == 0) p.vx *= p.onGround ? 0.8 : 0.965;

        // Never go faster than top speed in either direction
        if (p.vx > SPEED) p.vx = SPEED;
        if (p.vx < -SPEED) p.vx = -SPEED;
    }

    // 2. Steam and gravity. y grows downwards, so a minus speed means up.
    private static void updateVerticalSpeed(Player p, boolean flying) {
        if (flying) {
            p.vy -= POWER * DT;
            p.water -= FULL_TANK / TANK * p.waterUse * DT;
            if (p.water < 0) p.water = 0;
        }
        p.vy += GRAVITY * DT;
        if (p.vy > MAX_FALL_SPEED) p.vy = MAX_FALL_SPEED;
        if (p.vy < -MAX_RISE_SPEED) p.vy = -MAX_RISE_SPEED;
    }

    // 3. Move sideways, and stop at the walls and solid things
    private static void moveSideways(Player p) {
        double rightWall = p.kitchenWidth - Player.WIDTH;
        p.x += p.vx * DT;
        if (p.x < 0) {
            p.x = 0;
            p.vx = 0;
        }
        if (p.x > rightWall) {
            p.x = rightWall;
            p.vx = 0;
        }

        for (Kitchen.Platform platform : Kitchen.PLATFORMS) {
            if (!platform.solid() || !touches(p, platform)) continue;
            // Put the kettle back against the side that it hit
            if (p.vx > 0) p.x = platform.x() - Player.WIDTH;
            else if (p.vx < 0) p.x = platform.x() + platform.w();
            p.vx = 0;
        }

        if (p.microwaveWait > 0) return;   // closed, so you fly past in front of it
        for (Kitchen.Platform microwave : Kitchen.MICROWAVES) {
            if (!isEntering(p, microwave)) continue;
            goThroughMicrowave(p, microwave);
            return;
        }
    }

    /** Only the side counts. A microwave that opens again must not take a kettle that is in front of it. */
    private static boolean isEntering(Player p, Kitchen.Platform microwave) {
        if (p.vx == 0 || !touches(p, microwave)) return false;
        double depth = p.vx > 0 ? p.x + Player.WIDTH - microwave.x() : microwave.x() + microwave.w() - p.x;
        return depth < DOOR_DEPTH;
    }

    /** It keeps its speed, so it leaves the other microwave on the far side. */
    private static void goThroughMicrowave(Player p, Kitchen.Platform entrance) {
        int other = 1 - Kitchen.MICROWAVES.indexOf(entrance);
        Kitchen.Platform exit = Kitchen.MICROWAVES.get(other);
        p.x = p.vx > 0 ? exit.x() + exit.w() : exit.x() - Player.WIDTH;
        p.microwaveWait = MICROWAVE_WAIT;
    }

    // 4. Move up or down, and land on things
    private static void moveVertically(Player p, int buttons) {
        double feetBefore = p.y + Player.HEIGHT;
        boolean pressingDown = (buttons & DOWN) != 0;
        p.y += p.vy * DT;
        p.onGround = false;

        for (Kitchen.Platform platform : Kitchen.PLATFORMS) {
            if (!touches(p, platform)) continue;
            if (platform.solid()) {
                if (p.vy > 0) landOn(p, platform);
                else if (p.vy < 0) hitFromBelow(p, platform);
            } else {
                // A shelf holds you only when you come from above and are not pressing down.
                // The 0.01 allows for tiny rounding differences.
                boolean cameFromAbove = p.vy >= 0 && feetBefore <= platform.y() + 0.01;
                if (cameFromAbove && !pressingDown) landOn(p, platform);
            }
        }

        // The ceiling
        if (p.y < 0) {
            p.y = 0;
            p.vy = 0;
        }
    }

    private static void landOn(Player p, Kitchen.Platform platform) {
        p.y = platform.y() - Player.HEIGHT;
        p.vy = 0;
        p.onGround = true;
    }

    private static void hitFromBelow(Player p, Kitchen.Platform platform) {
        p.y = platform.y() + platform.h();
        p.vy = 0;
    }

    // 5. Refill water: quickly at a tap, slowly on the ground
    private static void refillWater(Player p) {
        if (isAtTap(p)) p.water += 110 * DT;
        else if (p.onGround) p.water += 14 * DT;
        if (p.water > FULL_TANK) p.water = FULL_TANK;
    }

    private static boolean isAtTap(Player p) {
        boolean nearWorktop = p.y > Kitchen.GROUND - Player.HEIGHT - 70;
        for (double tap : Kitchen.TAPS) {
            // The middle of the sink is 60 to the right of the tap
            if (Math.abs(p.x + Player.WIDTH / 2 - tap - 60) < 62 && nearWorktop) return true;
        }
        return false;
    }

    // 6. Shoot. This only pays for the shot. Fight moves it and decides what it hits.
    private static void shoot(Player p, int buttons) {
        p.shotFired = false;
        if (p.reload > 0) p.reload--;
        if (p.microwaveWait > 0) p.microwaveWait--;
        if ((buttons & SHOOT) != 0 && p.reload == 0 && p.water >= SHOT_WATER) {
            p.water -= SHOT_WATER;
            p.reload = RELOAD_STEPS;
            p.shotFired = true;
        }
    }

    /** True if the player overlaps this shelf or worktop. */
    static boolean touches(Player p, Kitchen.Platform r) {
        return p.x < r.x() + r.w() && p.x + Player.WIDTH > r.x()
            && p.y < r.y() + r.h() && p.y + Player.HEIGHT > r.y();
    }
}
