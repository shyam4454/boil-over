package boilover;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.random.RandomGenerator;

/**
 * Shots, items, the stove, scores and rounds for one room. Only the game loop uses it.
 *
 * Three hits make a kettle boil over, and the player who fired the last one gets a point.
 * A hot stove counts as a hit too, but nobody gets a point for it.
 * GameLength says when a round ends. A new round starts when every person asks for a replay,
 * or by itself after a pause, so that one person who has walked away cannot stop the others.
 */
final class Fight {
    static final int HEAT_PER_HIT = 2;          // so that a pea can be half a hit
    static final int HEAT_TO_BOIL_OVER = 3 * HEAT_PER_HIT;
    static final int RESPAWN_TICKS = 4 * Room.TICKS_PER_SECOND;   // enough for the explosion and the replay
    static final int FREEZE_TICKS = 2 * Room.TICKS_PER_SECOND;
    static final int FLIP_TICKS = 5 * Room.TICKS_PER_SECOND / 4;
    static final int BUBBLE_TICKS = 3 * Room.TICKS_PER_SECOND;
    static final int SAFE_TICKS = 90;                            // 1.5 seconds without hits after a start
    static final int LONGEST_PAUSE_TICKS = 15 * Room.TICKS_PER_SECOND;    // between two rounds

    /** Held by a browser after its player has pressed Replay. Movement does not use it. */
    static final int REPLAY = 32;

    private static final double PUSH_UP = 150;
    private static final double BURN_JUMP = 420;
    private static final double SLIP_JUMP = 330;
    private static final double SLIP_SPEED = 300;
    private static final int TICKS_BETWEEN_BURNS = 45;
    private static final double[] START_PLACES = {100, 700, 1000, 1500, 2000, 2350, 2700, 3150, 3750};

    private final List<Shot> shots = new ArrayList<>();
    private final List<Shot> endedShots = new ArrayList<>();   // since the last message to the browsers
    private final Items items;
    private final GameLength length;
    private int ticksLeft;     // only for a round that ends after some minutes
    private final Stove stove = new Stove();
    private long lastShotId;
    private Player winner;     // null while a round is being played
    private int pauseTicks;
    private volatile int round = 1;   // only the game loop changes it, but connection threads read it

    /** Tests give a random with a seed, so that every run is the same. */
    Fight(RandomGenerator random, GameLength length) {
        items = new Items(random);
        this.length = length;
        ticksLeft = length.ticks;
    }

    /** Call this once for each tick, after everyone has moved. */
    void step(List<Player> players) {
        if (winner != null) {
            pauseTicks--;
            if (pauseTicks == 0 || everyoneWantsReplay(players)) startNewRound(players);
            return;
        }
        for (Player player : players) {
            if (player.isNew) putAtStart(player, players);
            else countDown(player, players);
        }
        for (Player player : players) {
            if (player.isKnockedOut()) continue;
            if (player.shotFired) startShooting(player);
            else continueBurst(player);
        }
        moveShots(players);
        items.step(players);
        stove.step();
        burnPlayers(players);
        if (length.isTimed() && winner == null) countTime(players);
    }

    /** The clock waits while somebody is alone, so that friends have time to join. */
    private void countTime(List<Player> players) {
        if (players.size() < 2) return;
        if (ticksLeft > 0) ticksLeft--;
        if (ticksLeft > 0) return;
        Player leader = onlyLeader(players);
        if (leader == null) return;   // a tie, so the next point decides
        endRound(leader);
        shots.clear();
    }

    /** Returns null if two or more players share the best score. */
    private static Player onlyLeader(List<Player> players) {
        int best = players.stream().mapToInt(player -> player.score).max().orElseThrow();
        List<Player> leaders = players.stream().filter(player -> player.score == best).toList();
        return leaders.size() == 1 ? leaders.getFirst() : null;
    }

    private void endRound(Player best) {
        winner = best;
        pauseTicks = LONGEST_PAUSE_TICKS;
    }

    List<Shot> shots() {
        return Collections.unmodifiableList(shots);
    }

    /** The browsers need to know where a shot ended. Otherwise it disappears just before it touches the kettle. */
    List<Shot> endedShots() {
        return Collections.unmodifiableList(endedShots);
    }

    void forgetEndedShots() {
        endedShots.clear();
    }

    List<Item> items() {
        return items.all();
    }

    Stove.State stoveState() {
        return stove.state();
    }

    /** Returns null while a round is being played. */
    Player winner() {
        return winner;
    }

    /** Goes up by one each time that a new round starts. Any thread may call this. */
    int round() {
        return round;
    }

    /** Whole seconds until the next round starts by itself. 0 while a round is being played. */
    int secondsToNextRound() {
        return Math.ceilDiv(pauseTicks, Room.TICKS_PER_SECOND);
    }

    /** Whole seconds until the time is up. 0 after that, and always 0 if only the points count. */
    int secondsLeft() {
        return Math.ceilDiv(ticksLeft, Room.TICKS_PER_SECOND);
    }

    /** 0 if only the time counts. */
    int pointsToWin() {
        return length.points;
    }

    private static boolean everyoneWantsReplay(List<Player> players) {
        return players.stream().allMatch(player -> player.isBot || (player.buttons & REPLAY) != 0);
    }

    private void countDown(Player player, List<Player> players) {
        if (player.safeTicks > 0) player.safeTicks--;
        if (player.weaponTicks > 0) player.weaponTicks--;
        if (player.weaponTicks == 0) player.weapon = Weapon.DROP;
        if (player.burnTicks > 0) player.burnTicks--;
        if (!player.isKnockedOut()) return;
        player.respawnTicks--;
        if (!player.isKnockedOut()) putAtStart(player, players);
    }

    private void startShooting(Player player) {
        player.firedByPress = player.inputs.used();
        player.shotsOfPress = 0;
        fire(player);
        player.burstLeft = player.weapon.burst - 1;
        player.burstTicks = Weapon.TICKS_IN_BURST;
        if (player.weapon.shotsInItem() > 0) {
            player.weaponShots--;
            if (player.weaponShots <= 0) player.weaponTicks = 0;
        }
        if (player.weaponTicks == 0) player.weapon = Weapon.DROP;
    }

    private void continueBurst(Player player) {
        if (player.burstLeft == 0) return;
        player.burstTicks--;
        if (player.burstTicks > 0) return;
        fire(player);
        player.burstLeft--;
        player.burstTicks = Weapon.TICKS_IN_BURST;
    }

    private void fire(Player player) {
        for (double speedY : player.weapon.startSpeedsY) {
            shots.add(new Shot(++lastShotId, player, player.weapon, speedY));
        }
    }

    private void burnPlayers(List<Player> players) {
        for (Player player : players) {
            boolean canBurn = !player.isKnockedOut() && !player.isSafe() && player.burnTicks == 0;
            if (!canBurn || !stove.burns(player)) continue;
            player.burnTicks = TICKS_BETWEEN_BURNS;
            player.vy = -BURN_JUMP;
            heatUp(player, HEAT_PER_HIT, 0);
        }
    }

    private void moveShots(List<Player> players) {
        List<Shot> finished = new ArrayList<>();
        players.forEach(Player::rememberPlace);
        for (Shot shot : shots) {
            shot.move();
            Player target = findTarget(shot, players);
            if (target != null && isBlocked(shot, target)) {
                target.panBlocks--;
                shot.sendBack(target);
                continue;
            }
            if (target != null) hit(shot, target);
            if (target != null || shot.isFinished()) finished.add(shot);
        }
        shots.removeAll(finished);
        endedShots.addAll(finished);
        if (winner != null) shots.clear();
    }

    private static Player findTarget(Shot shot, List<Player> players) {
        for (Player player : players) {
            boolean canBeHit = player != shot.owner && !player.isKnockedOut() && !player.isSafe();
            boolean isTrappedAlready = shot.weapon == Weapon.BUBBLE && player.isInBubble();
            if (canBeHit && !isTrappedAlready && shot.touches(player)) return player;
        }
        return null;
    }

    /** A pan protects only the side that the kettle looks at. Inside a bubble there is no space to use it. */
    private static boolean isBlocked(Shot shot, Player target) {
        return target.panBlocks > 0 && !target.isInBubble() && !shot.hasLanded() && shot.direction == -target.facing;
    }

    private void hit(Shot shot, Player target) {
        boolean wasInBubble = target.isInBubble();
        shot.rememberHit(target);
        target.vx += shot.direction * shot.weapon.push;
        target.vy -= PUSH_UP;
        if (shot.weapon == Weapon.FREEZE) freeze(target);
        if (shot.weapon == Weapon.SOAP) flip(target);
        if (shot.weapon == Weapon.BUBBLE) trap(target);
        // Any shot at a kettle that is trapped in a bubble boils it over at once
        int heat = wasInBubble ? HEAT_TO_BOIL_OVER : shot.weapon.heat;
        heatUp(target, heat, shot.owner.id);
        if (!target.isKnockedOut()) return;

        shot.owner.score++;
        boolean hasEnoughPoints = !length.isTimed() && shot.owner.score >= length.points;
        if (hasEnoughPoints && winner == null) endRound(shot.owner);
    }

    private static void freeze(Player target) {
        target.frozenTicks = FREEZE_TICKS;
        target.burstLeft = 0;
    }

    /** The kettle floats up. Ice and soap have no effect inside a bubble. */
    private static void trap(Player target) {
        target.bubbleTicks = BUBBLE_TICKS;
        target.frozenTicks = 0;
        target.flippedTicks = 0;
        target.burstLeft = 0;
        target.vx = 0;
        target.vy = 0;
    }

    /** The kettle slips on, in the direction that it looks, and lands on its lid. */
    private static void flip(Player target) {
        target.flippedTicks = FLIP_TICKS;
        target.burstLeft = 0;
        target.vx = target.facing * SLIP_SPEED;
        target.vy = -SLIP_JUMP;
    }

    /** byId is the player who did it, or 0 for the stove. */
    private static void heatUp(Player target, int heat, int byId) {
        target.heat = Math.min(HEAT_TO_BOIL_OVER, target.heat + heat);
        if (target.heat < HEAT_TO_BOIL_OVER) return;
        target.respawnTicks = RESPAWN_TICKS;
        target.shotFired = false;
        target.knockedOutBy = byId;
    }

    private void startNewRound(List<Player> players) {
        winner = null;
        pauseTicks = 0;
        ticksLeft = length.ticks;
        round = round + 1;
        shots.clear();
        items.clear();
        stove.restart();
        for (Player player : players) {
            player.score = 0;
            putAtStart(player, players);
        }
    }

    private static void putAtStart(Player player, List<Player> players) {
        player.isNew = false;
        player.x = safestStart(player, players);
        player.y = Kitchen.GROUND - Player.HEIGHT;
        player.vx = 0;
        player.vy = 0;
        player.water = 100;
        player.onGround = true;
        player.heat = 0;
        player.reload = 0;
        player.shotFired = false;
        player.respawnTicks = 0;
        player.weapon = Weapon.DROP;
        player.weaponTicks = 0;
        player.burstLeft = 0;
        player.panBlocks = 0;
        player.frozenTicks = 0;
        player.flippedTicks = 0;
        player.bubbleTicks = 0;
        player.burnTicks = 0;
        player.safeTicks = SAFE_TICKS;
    }

    /** The place that is farthest from the nearest other player. */
    private static double safestStart(Player player, List<Player> players) {
        double best = START_PLACES[0];
        double bestDistance = -1;
        for (double place : START_PLACES) {
            double nearest = Kitchen.WORLD_WIDTH;
            for (Player other : players) {
                if (other != player && !other.isNew && !other.isKnockedOut()) nearest = Math.min(nearest, Math.abs(other.x - place));
            }
            if (nearest > bestDistance) {
                best = place;
                bestDistance = nearest;
            }
        }
        return best;
    }
}
