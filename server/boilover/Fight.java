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
    static final int BLIND_TICKS = 4 * Room.TICKS_PER_SECOND;    // client/egg.js uses it too
    static final int SAFE_TICKS = 90;                            // 1.5 seconds without hits after a start
    static final int LONGEST_PAUSE_TICKS = 15 * Room.TICKS_PER_SECOND;    // between two rounds

    /** Held by a browser after its player has pressed Replay. Movement does not use it. */
    static final int REPLAY = 32;

    /** Goes to the next weapon that the player carries. 64 is taken: see Room.ANSWER. */
    static final int SWITCH = 128;

    /** Between the middle of a soda can and the middle of a kettle. client/soda.js draws both. */
    static final double TRIGGER_DISTANCE = 75;
    static final double BLAST_DISTANCE = 130;

    private static final double CHANCE_OF_BACKWARDS = 0.35;
    private static final double LEAST_MISFIRE = 200;   // speed up or down
    private static final double MOST_MISFIRE = 560;
    private static final double PUSH_UP = 150;
    private static final double BURN_JUMP = 420;
    private static final double SLIP_JUMP = 330;
    private static final double SLIP_SPEED = 300;
    private static final int TICKS_BETWEEN_BURNS = 45;
    private static final double[] START_PLACES = {100, 700, 1000, 1500, 2000, 2350, 2700, 3150, 3750, 3950, 4480, 5030};
    static final int PEOPLE_FOR_LARGE_KITCHEN = 6;

    private final List<Shot> shots = new ArrayList<>();
    private final List<Shot> endedShots = new ArrayList<>();   // since the last message to the browsers
    private final RandomGenerator random;
    private final Items items;
    private final GameLength length;
    private int ticksLeft;     // only for a round that ends after some minutes
    private final Stove stove = new Stove();
    private final Jars jars;
    private long lastShotId;
    private Difficulty difficulty = Difficulty.LEVEL_1;  // changes only between two rounds
    private double kitchenWidth = Kitchen.SMALL_WIDTH;   // changes only between two rounds
    private Player winner;     // null while a round is being played
    private int pauseTicks;
    private volatile int round = 1;   // only the game loop changes it, but connection threads read it

    /** Tests give a random with a seed, so that every run is the same. */
    Fight(RandomGenerator random, GameLength length) {
        this.random = random;
        items = new Items(random);
        jars = new Jars(random);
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
            readSwitchButton(player);
            if (player.isKnockedOut()) continue;
            if (player.shotFired) startShooting(player);
            else continueBurst(player);
        }
        // Somebody who has left can no longer score, so their shots and soda cans go too
        shots.removeIf(shot -> !players.contains(shot.owner));
        moveShots(players);
        burstCans(players);
        if (winner != null) shots.clear();
        jars.step(shots, items);
        items.step(players);
        stove.step();
        burnPlayers(players);
        if (length.isTimed() && winner == null) countTime(players);
    }

    /** Holding the button switches only once. */
    private static void readSwitchButton(Player player) {
        boolean isSwitching = (player.buttons & SWITCH) != 0;
        if (isSwitching && !player.wasSwitching && !player.isKnockedOut()) player.switchWeapon();
        player.wasSwitching = isSwitching;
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

    List<Integer> brokenJars() {
        return jars.broken();
    }

    double kitchenWidth() {
        return kitchenWidth;
    }

    Difficulty difficulty() {
        return difficulty;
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
        if (player.weaponTicks == 0 && player.weapon != Weapon.DROP) player.useNormalShot();
        if (player.burnTicks > 0) player.burnTicks--;
        if (player.blindTicks > 0) player.blindTicks--;
        if (!player.isKnockedOut()) return;
        player.respawnTicks--;
        if (!player.isKnockedOut()) putAtStart(player, players);
    }

    private void startShooting(Player player) {
        player.firedByPress = player.inputs.used();
        player.shotsOfPress = 0;
        player.pressDamage = new PressDamage();
        fire(player);
        player.burstLeft = player.weapon.burst - 1;
        player.burstTicks = Weapon.TICKS_IN_BURST;
        if (player.weapon.shotsInItem() > 0) {
            player.weaponShots--;
            if (player.weaponShots <= 0) player.weaponTicks = 0;
        }
        if (player.weaponTicks == 0 && player.weapon != Weapon.DROP) player.useNormalShot();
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
            Shot shot = new Shot(++lastShotId, player, player.weapon, speedY);
            if (player.blindTicks > 0) misfire(shot);
            shots.add(shot);
        }
    }

    private void misfire(Shot shot) {
        double extraSpeedY = random.nextDouble(LEAST_MISFIRE, MOST_MISFIRE);
        if (random.nextBoolean()) extraSpeedY = -extraSpeedY;
        shot.misfire(random.nextDouble() < CHANCE_OF_BACKWARDS, extraSpeedY);
    }

    private void burnPlayers(List<Player> players) {
        for (Player player : players) {
            boolean canBurn = canBeHurt(player) && player.burnTicks == 0;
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
                target.lidBlocks--;
                shot.sendBack(target);
                continue;
            }
            if (target != null) hit(shot, target);
            if (target != null || shot.isFinished()) finished.add(shot);
        }
        shots.removeAll(finished);
        endedShots.addAll(finished);
    }

    /** A soda can bursts when any kettle comes near, and boils over every kettle around it. That includes its owner. */
    private void burstCans(List<Player> players) {
        List<Shot> burst = new ArrayList<>();
        for (Shot can : shots) {
            if (!can.isArmed()) continue;
            Player trigger = players.stream()
                .filter(player -> canBeHurt(player) && can.isNear(player, TRIGGER_DISTANCE))
                .findFirst().orElse(null);
            if (trigger == null) continue;
            can.rememberBlast(trigger);
            burst.add(can);
            for (Player player : players) {
                if (canBeHurt(player) && can.isNear(player, BLAST_DISTANCE)) hurtWithCan(can, player);
            }
        }
        shots.removeAll(burst);
        endedShots.addAll(burst);
    }

    private void hurtWithCan(Shot can, Player player) {
        heatUp(player, can.weapon.heat, can.owner.id);
        if (player != can.owner) givePoint(can.owner);
    }

    private static boolean canBeHurt(Player player) {
        return !player.isKnockedOut() && !player.isSafe();
    }

    /** If the shot touches several kettles at once, the one in front takes it and protects the others. */
    private static Player findTarget(Shot shot, List<Player> players) {
        if (shot.weapon == Weapon.SODA) return null;   // see burstCans
        Player closest = null;
        for (Player player : players) {
            boolean canBeHit = player != shot.owner && canBeHurt(player);
            boolean isTrappedAlready = shot.weapon == Weapon.BUBBLE && player.isInBubble();
            if (!canBeHit || isTrappedAlready || !shot.touches(player)) continue;
            if (closest == null || shot.distanceTo(player) < shot.distanceTo(closest)) closest = player;
        }
        return closest;
    }

    /** A pot lid protects only the side that the kettle looks at. Inside a bubble there is no space to use it. */
    private static boolean isBlocked(Shot shot, Player target) {
        return target.lidBlocks > 0 && !target.isInBubble() && !shot.hasLanded() && shot.direction == -target.facing;
    }

    private void hit(Shot shot, Player target) {
        boolean wasInBubble = target.isInBubble();
        shot.rememberHit(target);
        target.vx += shot.direction * shot.weapon.push;
        target.vy -= PUSH_UP;
        if (shot.weapon == Weapon.FREEZE) freeze(target);
        if (shot.weapon == Weapon.SOAP) flip(target);
        if (shot.weapon == Weapon.BUBBLE) trap(target);
        if (shot.weapon == Weapon.EGG) target.blindTicks = BLIND_TICKS;
        // Any shot at a kettle that is trapped in a bubble boils it over at once
        int heat = wasInBubble ? HEAT_TO_BOIL_OVER : shot.damage.limit(target, shot.weapon.heat);
        heatUp(target, heat, shot.owner.id);
        if (target.isKnockedOut()) givePoint(shot.owner);
    }

    private void givePoint(Player player) {
        player.score++;
        boolean hasEnoughPoints = !length.isTimed() && player.score >= length.points;
        if (hasEnoughPoints && winner == null) endRound(player);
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

    /** byId is the player who did it, or 0 for the stove. With a soda can it can be the target itself. */
    private static void heatUp(Player target, int heat, int byId) {
        target.heat = Math.min(HEAT_TO_BOIL_OVER, target.heat + heat);
        if (target.heat < HEAT_TO_BOIL_OVER) return;
        target.respawnTicks = RESPAWN_TICKS;
        target.shotFired = false;
        target.knockedOutBy = byId;
    }

    /** Tests call this to get to a higher level. */
    void startNewRound(List<Player> players) {
        winner = null;
        pauseTicks = 0;
        ticksLeft = length.ticks;
        round = round + 1;
        difficulty = difficulty.next();
        kitchenWidth = widthFor(players);
        shots.clear();
        items.restart(kitchenWidth, difficulty);
        stove.restart(difficulty);
        jars.restart();
        for (Player player : players) {
            player.score = 0;
            putAtStart(player, players);
        }
    }

    /** Everybody is put at a new place right after this, so nobody can be left behind the wall. */
    private static double widthFor(List<Player> players) {
        long people = players.stream().filter(player -> !player.isBot).count();
        return people >= PEOPLE_FOR_LARGE_KITCHEN ? Kitchen.WORLD_WIDTH : Kitchen.SMALL_WIDTH;
    }

    private void putAtStart(Player player, List<Player> players) {
        player.isNew = false;
        player.kitchenWidth = kitchenWidth;
        player.waterUse = difficulty.waterUse;
        player.x = safestStart(player, players);
        player.y = Kitchen.GROUND - Player.HEIGHT;
        player.vx = 0;
        player.vy = 0;
        player.water = 100;
        player.onGround = true;
        player.heat = 0;
        player.reload = 0;
        player.shotFired = false;
        player.microwaveWait = 0;
        player.respawnTicks = 0;
        player.loseAllWeapons();
        player.lidBlocks = 0;
        player.frozenTicks = 0;
        player.flippedTicks = 0;
        player.bubbleTicks = 0;
        player.burnTicks = 0;
        player.blindTicks = 0;
        player.safeTicks = SAFE_TICKS;
    }

    /** The place that is farthest from the nearest other player. */
    private static double safestStart(Player player, List<Player> players) {
        double best = START_PLACES[0];
        double bestDistance = -1;
        for (double place : START_PLACES) {
            if (place > player.kitchenWidth) continue;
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
