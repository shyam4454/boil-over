package boilover;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.random.RandomGenerator;

/** Puts items in the kitchen and gives them to the first kettle that touches them. */
final class Items {
    static final int TICKS_BETWEEN_ITEMS = 4 * Room.TICKS_PER_SECOND;
    static final int MOST_ITEMS = 5;
    static final int PAN_BLOCKS = 4;   // shots that one pan stops
    static final int WEAPON_TICKS = 8 * Room.TICKS_PER_SECOND;

    private record Place(double x, double y) {
    }

    /** One on each shelf and rail, and one on the worktop. Reaching most of them costs water. */
    private static final List<Place> PLACES = List.of(
        above(220, 306), above(644, 414), above(1033, 262), above(1400, Kitchen.GROUND),
        above(1540, 306), above(1924, 414), above(2325, 262),
        above(2770, 420), above(3045, 500), above(3330, 330), above(3675, 250));

    private final RandomGenerator random;
    private final List<Item> items = new ArrayList<>();
    private long lastId;
    private int ticksUntilNext = TICKS_BETWEEN_ITEMS;

    Items(RandomGenerator random) {
        this.random = random;
    }

    private static Place above(double x, double surface) {
        return new Place(x, surface - Item.RADIUS - 4);
    }

    /** Call this once for each tick. */
    void step(List<Player> players) {
        ticksUntilNext--;
        if (ticksUntilNext <= 0) {
            ticksUntilNext = TICKS_BETWEEN_ITEMS;
            if (items.size() < MOST_ITEMS) addItem();
        }
        for (Player player : players) {
            if (!player.isKnockedOut()) items.removeIf(item -> tryToTake(item, player));
        }
    }

    List<Item> all() {
        return Collections.unmodifiableList(items);
    }

    void clear() {
        items.clear();
        ticksUntilNext = TICKS_BETWEEN_ITEMS;
    }

    private void addItem() {
        List<Place> free = PLACES.stream().filter(this::isFree).toList();
        Place place = free.get(random.nextInt(free.size()));
        Item.Kind[] kinds = Item.Kind.values();
        items.add(new Item(++lastId, kinds[random.nextInt(kinds.length)], place.x(), place.y()));
    }

    private boolean isFree(Place place) {
        return items.stream().noneMatch(item -> item.x() == place.x());
    }

    private static boolean tryToTake(Item item, Player player) {
        if (!item.touches(player)) return false;
        switch (item.kind()) {
            case WATER -> player.water = 100;
            case ICE -> player.heat = 0;
            case PAN -> player.panBlocks = PAN_BLOCKS;
            default -> {
                player.weapon = item.kind().weapon;
                player.weaponTicks = WEAPON_TICKS;
            }
        }
        return true;
    }
}
