package boilover;

import java.util.List;

/**
 * Makes kettles solid from the side. You can push another kettle, but you must fly over or under it to pass.
 * client/spacing.js does the same calculations in the browser.
 */
final class Spacing {
    /** One push can move a kettle into the next one, so we look several times in one tick. */
    static final int PASSES = 4;

    /** World units for each kettle in one pass. In one tick this is a little more than it can fly, so nobody gets through. */
    static final double PUSH = 1.5;

    /** Less than the picture, so that you can fly closely over a handle. */
    static final double SOLID_HEIGHT = 36;

    private Spacing() {
    }

    /** Call this once for each tick, after everyone has moved. */
    static void slideApart(List<Player> players) {
        for (int pass = 0; pass < PASSES; pass++) {
            for (int i = 0; i < players.size(); i++) {
                for (int j = i + 1; j < players.size(); j++) pushApart(players.get(i), players.get(j));
            }
        }
    }

    private static void pushApart(Player player, Player other) {
        if (player.isKnockedOut() || other.isKnockedOut()) return;
        double overlap = Player.WIDTH - Math.abs(player.x - other.x);
        if (overlap <= 0 || Math.abs(player.y - other.y) >= SOLID_HEIGHT) return;
        boolean isLeft = player.x == other.x ? player.id < other.id : player.x < other.x;
        Player left = isLeft ? player : other;
        Player right = isLeft ? other : player;
        double size = Math.min(PUSH, overlap / 2);
        boolean hasLeftMoved = slide(left, -size);
        boolean hasRightMoved = slide(right, size);
        // One stands against a wall, so the other must go back the whole way
        if (!hasLeftMoved) slide(right, Math.min(PUSH, overlap) - size);
        if (!hasRightMoved) slide(left, size - Math.min(PUSH, overlap));
    }

    /** Walls and solid things stop it. Returns false if it could not move. */
    private static boolean slide(Player player, double distance) {
        double xBefore = player.x;
        player.x = Math.clamp(player.x + distance, 0, player.kitchenWidth - Player.WIDTH);
        for (Kitchen.Platform platform : Kitchen.PLATFORMS) {
            if (platform.solid() && Movement.touches(player, platform)) player.x = xBefore;
        }
        return player.x != xBefore;
    }
}
