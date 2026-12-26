package boilover;

import java.util.HashMap;
import java.util.Map;

/**
 * Counts what one press of the shoot button has done. Some weapons fire several shots at once. Without a limit,
 * all of them would hit from close by, and one press would boil a kettle over.
 */
final class PressDamage {
    static final int MOST_HEAT = 2 * Fight.HEAT_PER_HIT;

    private final Map<Integer, Integer> heatByPlayer = new HashMap<>();   // the key is the player id

    /** Returns how much of this heat is still allowed for this target. */
    int limit(Player target, int heat) {
        int before = heatByPlayer.getOrDefault(target.id, 0);
        int allowed = Math.min(heat, MOST_HEAT - before);
        heatByPlayer.put(target.id, before + allowed);
        return allowed;
    }
}
