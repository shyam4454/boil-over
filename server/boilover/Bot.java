package boilover;

import java.util.List;
import java.util.random.RandomGenerator;

/**
 * Plays one kettle. It only chooses buttons, exactly like a person, so it cannot cheat.
 *
 * It thinks only a few times a second and sometimes does not shoot. That makes it possible to beat.
 */
final class Bot {
    private static final double SHOOT_DISTANCE = 420;
    private static final double GOOD_DISTANCE = 180;      // it does not come closer than this
    private static final double SAME_HEIGHT = 40;
    private static final double LOW_WATER = 25;
    private static final double ENOUGH_WATER = 85;
    private static final double DISTANCE_TO_MICROWAVE = 160;
    private static final double SPACE_ABOVE_MICROWAVE = 30;
    private static final double SINK_OFFSET = 60;         // the middle of the sink is right of the tap

    final Player player;
    private final BotLevel level;
    private final RandomGenerator random;
    private int ticksUntilThinking;
    private int buttons;
    private boolean isRefilling;

    Bot(Player player, BotLevel level, RandomGenerator random) {
        this.player = player;
        this.level = level;
        this.random = random;
        this.ticksUntilThinking = random.nextInt(level.thinkTicks);   // so that bots do not all think together
    }

    int chooseButtons(List<Player> others, Stove.State stove) {
        if (ticksUntilThinking-- > 0) return buttons;
        ticksUntilThinking = level.thinkTicks;

        if (player.water < LOW_WATER) isRefilling = true;
        if (player.water > ENOUGH_WATER) isRefilling = false;

        Player target = nearest(others);
        if (isRefilling) buttons = goToTap();
        else if (target == null) buttons = 0;
        else buttons = chase(target) | maybeShoot(target);
        if (stove != Stove.State.OFF && Stove.isAboveHob(player)) buttons |= Movement.FLY;
        boolean canTakeOutWeapon = player.weapon == Weapon.DROP && !player.storedWeapons().isEmpty();
        if (canTakeOutWeapon) buttons |= Fight.SWITCH;
        return buttons;
    }

    private Player nearest(List<Player> others) {
        Player nearest = null;
        double shortest = Double.MAX_VALUE;
        for (Player other : others) {
            if (other == player || other.isKnockedOut()) continue;
            double distance = Math.hypot(other.x - player.x, other.y - player.y);
            if (distance < shortest) {
                nearest = other;
                shortest = distance;
            }
        }
        return nearest;
    }

    private int goToTap() {
        double nearestSink = Kitchen.TAPS[0] + SINK_OFFSET;
        for (double tap : Kitchen.TAPS) {
            if (tap > player.kitchenWidth) continue;
            double sink = tap + SINK_OFFSET;
            if (Math.abs(sink - player.centreX()) < Math.abs(nearestSink - player.centreX())) nearestSink = sink;
        }
        return moveTowards(nearestSink, 30) | dropFromShelf();
    }

    private int chase(Player target) {
        int chosen = moveTowards(target.centreX(), GOOD_DISTANCE);
        double higher = player.y - target.y;   // more than 0 if the target is above us
        if (higher > SAME_HEIGHT / 2) chosen |= Movement.FLY;
        else if (higher < -SAME_HEIGHT) chosen |= dropFromShelf();
        return chosen;
    }

    private int moveTowards(double x, double closeEnough) {
        double distance = x - player.centreX();
        if (Math.abs(distance) <= closeEnough) return 0;
        int direction = distance < 0 ? Movement.LEFT : Movement.RIGHT;
        return isStuck(direction) || isInFrontOfMicrowave(direction) ? direction | Movement.FLY : direction;
    }

    /** We pressed this way last time, but the fridge is in the way. */
    private boolean isStuck(int direction) {
        return (buttons & direction) != 0 && player.vx == 0;
    }

    /** It flies over a microwave. Otherwise it would suddenly be far away from the kettle that it follows. */
    private boolean isInFrontOfMicrowave(int direction) {
        for (Kitchen.Platform microwave : Kitchen.MICROWAVES) {
            double gap = direction == Movement.RIGHT
                ? microwave.x() - (player.x + Player.WIDTH)
                : player.x - (microwave.x() + microwave.w());
            boolean isLower = player.y + Player.HEIGHT > microwave.y() - SPACE_ABOVE_MICROWAVE;
            if (gap >= 0 && gap < DISTANCE_TO_MICROWAVE && isLower) return true;
        }
        return false;
    }

    private int dropFromShelf() {
        boolean isOnWorktop = player.y >= Kitchen.GROUND - Player.HEIGHT;
        return isOnWorktop ? 0 : Movement.DOWN;
    }

    private int maybeShoot(Player target) {
        double distance = target.centreX() - player.centreX();
        boolean isFacing = distance * player.facing > 0;
        boolean isInRange = Math.abs(distance) < SHOOT_DISTANCE
            && Math.abs(target.centreY() - player.centreY()) < SAME_HEIGHT;
        if (!isInRange) return 0;
        // A tap in the right direction turns us round before the next shot
        if (!isFacing) return distance < 0 ? Movement.LEFT : Movement.RIGHT;
        return random.nextDouble() < level.shootChance ? Movement.SHOOT : 0;
    }
}
