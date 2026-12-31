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
    private static final double ITEM_REACH = 12;
    private static final double SAME_HEIGHT = 40;
    private static final double LOW_WATER = 25;
    private static final double ENOUGH_WATER = 85;
    private static final double DISTANCE_TO_MICROWAVE = 160;
    private static final double SPACE_ABOVE_MICROWAVE = 30;
    private static final double ITEM_DISTANCE = 380;      // it does not go farther for an item
    private static final double DISTANCE_TO_KETTLE = 60;  // then it starts to fly over it
    private static final double DODGE_DISTANCE = 230;
    private static final double DODGE_HEIGHT = 60;
    private static final double SODA_DISTANCE = 170;
    private static final int TICKS_TO_TURN = 3;
    private static final double SINK_OFFSET = 60;         // the middle of the sink is right of the tap

    private static final int SIDEWAYS = Movement.LEFT | Movement.RIGHT;

    final Player player;
    private final BotLevel level;
    private final RandomGenerator random;
    private List<Player> kettles = List.of();   // all of them, also this one
    private int ticksUntilThinking;
    private int ticksToTurn;   // more than 0 while it presses a direction only to turn round
    private int buttons;
    private boolean isRefilling;

    Bot(Player player, BotLevel level, RandomGenerator random) {
        this.player = player;
        this.level = level;
        this.random = random;
        this.ticksUntilThinking = random.nextInt(level.thinkTicks(1));   // so that bots do not all think together
    }

    /** skill is the level of the round, from 1. A higher one makes better choices. */
    int chooseButtons(List<Player> others, Fight fight, int skill) {
        if (ticksUntilThinking-- > 0) {
            stopTurning();
            return buttons;
        }
        ticksUntilThinking = level.thinkTicks(skill);
        ticksToTurn = 0;
        kettles = others;

        if (player.water < LOW_WATER) isRefilling = true;
        if (player.water > ENOUGH_WATER) isRefilling = false;

        Player target = nearest(others);
        Item item = level.fetchesItems(skill) ? nearestItem(fight.items()) : null;
        if (isRefilling) buttons = goToTap();
        else if (item != null) buttons = moveTo(item.x(), item.y(), ITEM_REACH) | shotAt(target, skill);
        else if (target == null) buttons = 0;
        else buttons = fight(target, skill);
        if (fight.stoveState() != Stove.State.OFF && Stove.isAboveHob(player)) buttons |= Movement.FLY;
        if (level.dodges(skill) && isInDanger(fight.shots())) buttons = buttons & ~Movement.DOWN | Movement.FLY;
        boolean canTakeOutWeapon = player.weapon == Weapon.DROP && !player.storedWeapons().isEmpty();
        if (canTakeOutWeapon) buttons |= Fight.SWITCH;
        return buttons;
    }

    private int fight(Player target, int skill) {
        int move = moveTo(target.centreX(), target.centreY(), GOOD_DISTANCE);
        if ((move & SIDEWAYS) == 0) ticksToTurn = TICKS_TO_TURN;   // it is close enough, so it only wants to look that way
        return move | maybeShoot(target, skill);
    }

    /** Holding the button until the next decision would take it past the target, and it would have to turn again. */
    private void stopTurning() {
        if (ticksToTurn == 0) return;
        ticksToTurn--;
        if (ticksToTurn == 0) buttons &= ~SIDEWAYS;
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

    /** Returns null if there is none close by. */
    private Item nearestItem(List<Item> items) {
        Item nearest = null;
        double shortest = ITEM_DISTANCE;
        for (Item item : items) {
            double distance = Math.hypot(item.x() - player.centreX(), item.y() - player.centreY());
            if (distance < shortest) {
                nearest = item;
                shortest = distance;
            }
        }
        return nearest;
    }

    /** A shot flies at it, or a soda can waits close by. It then flies up, over the danger. */
    private boolean isInDanger(List<Shot> shots) {
        for (Shot shot : shots) {
            if (shot.owner != player && shot.weapon == Weapon.SODA && shot.isNear(player, SODA_DISTANCE)) return true;
            double distance = (player.centreX() - shot.x) * shot.direction;   // less than 0 if it has passed
            boolean isAtItsHeight = Math.abs(shot.y - player.centreY()) < DODGE_HEIGHT;
            if (shot.owner != player && isAtItsHeight && distance > 0 && distance < DODGE_DISTANCE) return true;
        }
        return false;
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

    private int moveTo(double x, double y, double closeEnough) {
        int chosen = moveTowards(x, closeEnough);
        double higher = player.centreY() - y;   // more than 0 if that place is above us
        if (higher > SAME_HEIGHT / 2) chosen |= Movement.FLY;
        else if (higher < -SAME_HEIGHT) chosen |= dropFromShelf();
        return chosen;
    }

    private int moveTowards(double x, double closeEnough) {
        double distance = x - player.centreX();
        if (Math.abs(distance) <= closeEnough) return 0;
        int direction = distance < 0 ? Movement.LEFT : Movement.RIGHT;
        boolean mustFly = isStuck(direction) || isInFrontOfMicrowave(direction);
        if (!mustFly) return isBehindKettle(direction) && player.water >= LOW_WATER ? direction | Movement.FLY : direction;
        // Flying uses each drop at once, so a dry kettle must first stand still and fill up
        boolean isTooDry = player.onGround && player.water < LOW_WATER;
        return isTooDry ? 0 : direction | Movement.FLY;
    }

    /** We pressed this way last time, but the fridge is in the way. */
    private boolean isStuck(int direction) {
        return (buttons & direction) != 0 && player.vx == 0;
    }

    /** Kettles are solid. A dry bot pushes, and one with water flies over. */
    private boolean isBehindKettle(int direction) {
        for (Player other : kettles) {
            if (other == player || other.isKnockedOut()) continue;
            double distance = direction == Movement.RIGHT ? other.x - player.x : player.x - other.x;
            boolean isInFront = distance > 0 && distance < Player.WIDTH + DISTANCE_TO_KETTLE;
            if (isInFront && Math.abs(other.y - player.y) < Player.HEIGHT) return true;
        }
        return false;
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

    /** Only the shoot button, so that it does not turn away from the item that it wants. */
    private int shotAt(Player target, int skill) {
        return target == null ? 0 : maybeShoot(target, skill) & Movement.SHOOT;
    }

    private int maybeShoot(Player target, int skill) {
        double distance = target.centreX() - player.centreX();
        boolean isFacing = distance * player.facing > 0;
        boolean isInRange = Math.abs(distance) < SHOOT_DISTANCE
            && Math.abs(target.centreY() - player.centreY()) < SAME_HEIGHT;
        if (!isInRange) return 0;
        // A tap in the right direction turns us round before the next shot
        if (!isFacing) return distance < 0 ? Movement.LEFT : Movement.RIGHT;
        return random.nextDouble() < level.shootChance(skill) ? Movement.SHOOT : 0;
    }
}
