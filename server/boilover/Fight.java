package boilover;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Shots, hits, scores and rounds for one room. Only the game loop uses it.
 *
 * Three hits make a kettle boil over, and the player who fired the last one gets a point.
 * The first to five points wins. A new round starts when every person asks for a replay,
 * or by itself after a pause, so that one person who has walked away cannot stop the others.
 */
final class Fight {
    static final int HITS_TO_BOIL_OVER = 3;
    static final int POINTS_TO_WIN = 5;
    static final int RESPAWN_TICKS = 2 * Room.TICKS_PER_SECOND;
    static final int SAFE_TICKS = 90;                            // 1.5 seconds without hits after a start
    static final int LONGEST_PAUSE_TICKS = 15 * Room.TICKS_PER_SECOND;    // between two rounds

    /** Held by a browser after its player has pressed Replay. Movement does not use it. */
    static final int REPLAY = 32;

    private static final double PUSH_SIDEWAYS = 250;
    private static final double PUSH_UP = 150;
    private static final double[] START_PLACES = {100, 700, 1000, 1500, 2000, 2350};

    private final List<Shot> shots = new ArrayList<>();
    private long lastShotId;
    private Player winner;     // null while a round is being played
    private int pauseTicks;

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
            if (player.shotFired && !player.isKnockedOut()) shots.add(new Shot(++lastShotId, player));
        }
        moveShots(players);
    }

    List<Shot> shots() {
        return Collections.unmodifiableList(shots);
    }

    /** Returns null while a round is being played. */
    Player winner() {
        return winner;
    }

    /** Whole seconds until the next round starts by itself. 0 while a round is being played. */
    int secondsToNextRound() {
        return Math.ceilDiv(pauseTicks, Room.TICKS_PER_SECOND);
    }

    private static boolean everyoneWantsReplay(List<Player> players) {
        return players.stream().allMatch(player -> player.isBot || (player.buttons & REPLAY) != 0);
    }

    private void countDown(Player player, List<Player> players) {
        if (player.safeTicks > 0) player.safeTicks--;
        if (!player.isKnockedOut()) return;
        player.respawnTicks--;
        if (!player.isKnockedOut()) putAtStart(player, players);
    }

    private void moveShots(List<Player> players) {
        List<Shot> finished = new ArrayList<>();
        for (Shot shot : shots) {
            shot.move();
            Player target = findTarget(shot, players);
            if (target != null) hit(shot, target);
            if (target != null || shot.isFinished()) finished.add(shot);
        }
        shots.removeAll(finished);
        if (winner != null) shots.clear();
    }

    private static Player findTarget(Shot shot, List<Player> players) {
        for (Player player : players) {
            boolean canBeHit = player != shot.owner && !player.isKnockedOut() && !player.isSafe();
            if (canBeHit && shot.touches(player)) return player;
        }
        return null;
    }

    private void hit(Shot shot, Player target) {
        target.heat++;
        target.vx += shot.direction * PUSH_SIDEWAYS;
        target.vy -= PUSH_UP;
        if (target.heat < HITS_TO_BOIL_OVER) return;

        target.respawnTicks = RESPAWN_TICKS;
        target.shotFired = false;
        shot.owner.score++;
        if (shot.owner.score >= POINTS_TO_WIN && winner == null) {
            winner = shot.owner;
            pauseTicks = LONGEST_PAUSE_TICKS;
        }
    }

    private void startNewRound(List<Player> players) {
        winner = null;
        pauseTicks = 0;
        shots.clear();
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
