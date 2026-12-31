package boilover;

import java.util.List;

/**
 * Pushes overlapping kettles apart. You feel a soft bump, and nobody can hide inside another kettle.
 * The push is slower than a flying kettle, so a kettle that keeps flying still gets past.
 * client/spacing.js does the same for your own kettle.
 */
final class Spacing {
    /** World units for each kettle in one tick. A flying kettle moves about 5. */
    static final double SLIDE = 1.8;

    private Spacing() {
    }

    /** Call this once for each tick, after everyone has moved. */
    static void slideApart(List<Player> players) {
        double[] slides = new double[players.size()];   // all of them first, so that the order does not matter
        for (int i = 0; i < players.size(); i++) {
            for (Player other : players) slides[i] += slideAwayFrom(players.get(i), other);
        }
        for (int i = 0; i < players.size(); i++) {
            slide(players.get(i), Math.clamp(slides[i], -SLIDE, SLIDE));   // several kettles together cannot hold one
        }
    }

    /** How far to move the player because of one other kettle. A minus number is to the left. */
    private static double slideAwayFrom(Player player, Player other) {
        if (player == other || player.isKnockedOut() || other.isKnockedOut()) return 0;
        double distanceX = player.x - other.x;
        double overlap = Player.WIDTH - Math.abs(distanceX);
        boolean isOverlapping = overlap > 0 && Math.abs(player.y - other.y) < Player.HEIGHT;
        if (!isOverlapping) return 0;
        boolean goesLeft = distanceX == 0 ? player.id < other.id : distanceX < 0;
        double size = Math.min(SLIDE, overlap / 2);   // stop exactly side by side
        return goesLeft ? -size : size;
    }

    /** Walls and solid things stop it. */
    private static void slide(Player player, double distance) {
        double xBefore = player.x;
        player.x = Math.clamp(player.x + distance, 0, player.kitchenWidth - Player.WIDTH);
        for (Kitchen.Platform platform : Kitchen.PLATFORMS) {
            if (platform.solid() && Movement.touches(player, platform)) player.x = xBefore;
        }
    }
}
