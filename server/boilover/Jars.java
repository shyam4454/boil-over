package boilover;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.random.RandomGenerator;

/** The glass jars on the shelves. A shot breaks them, and sometimes an item falls out. Later they come back. */
final class Jars {
    static final int TICKS_UNTIL_BACK = 25 * Room.TICKS_PER_SECOND;
    static final double WIDTH = 44;
    static final double HEIGHT = 72;
    private static final double CHANCE_OF_ITEM = 0.5;

    private final RandomGenerator random;

    /** For each jar in Kitchen.JARS, the ticks until it is back. 0 if it is whole. */
    private final int[] ticksUntilBack = new int[Kitchen.JARS.size()];

    Jars(RandomGenerator random) {
        this.random = random;
    }

    /** Call this once for each tick. The shots fly on, so a jar does not protect anybody. */
    void step(List<Shot> shots, Items items) {
        for (int i = 0; i < ticksUntilBack.length; i++) {
            Kitchen.Jar jar = Kitchen.JARS.get(i);
            if (ticksUntilBack[i] > 0) {
                ticksUntilBack[i]--;
            } else if (shots.stream().anyMatch(shot -> shot.touchesBox(jar.x(), jar.y() - HEIGHT, WIDTH, HEIGHT))) {
                ticksUntilBack[i] = TICKS_UNTIL_BACK;
                if (random.nextDouble() < CHANCE_OF_ITEM) items.dropFromJar(jar.x() + WIDTH / 2, jar.y());
            }
        }
    }

    /** The places of the broken ones in Kitchen.JARS, which client/jars.js has in the same order. */
    List<Integer> broken() {
        List<Integer> broken = new ArrayList<>();
        for (int i = 0; i < ticksUntilBack.length; i++) {
            if (ticksUntilBack[i] > 0) broken.add(i);
        }
        return broken;
    }

    void restart() {
        Arrays.fill(ticksUntilBack, 0);
    }
}
