package boilover;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.random.RandomGenerator;

/** Puts items in the kitchen and gives them to the first kettle that touches them. */
final class Items {
    static final int TICKS_BETWEEN_ITEMS = 4 * Room.TICKS_PER_SECOND;
    static final int MOST_ITEMS = 5;
    static final int PAN_BLOCKS = 4;   // shots that one pan stops
    static final int WEAPON_TICKS = 8 * Room.TICKS_PER_SECOND;

    static final int TICKS_TO_NEXT_ICE_CUBE = 12 * Room.TICKS_PER_SECOND;

    private record Place(double x, double y) {
    }

    /** One on each shelf and rail, and one on the worktop. Reaching most of them costs water. */
    private static final List<Place> PLACES = List.of(
        above(220, 306), above(644, 414), above(1033, 262), above(1400, Kitchen.GROUND),
        above(1540, 306), above(1924, 414), above(2325, 262),
        above(2770, 420), above(3045, 500), above(3330, 330), above(3675, 250));

    /** Pans hang on these three rails, so a pan can only be found there. */
    private static final List<Place> PAN_PLACES = List.of(above(644, 414), above(1924, 414), above(2770, 420));

    /** Bread pops out of the toaster, which client/decorations.js draws. */
    private static final List<Place> TOAST_PLACES = List.of(above(1074, Kitchen.GROUND - 91));

    private static final Place MIDDLE_OF_FRIDGE = new Place(1248, 525);

    /** The ice cube is always in the fridge, so it is not one of the random items. */
    private static final List<Item.Kind> RANDOM_KINDS =
        Arrays.stream(Item.Kind.values()).filter(kind -> kind != Item.Kind.FREEZE).toList();

    private final RandomGenerator random;
    private final List<Item> items = new ArrayList<>();
    private long lastId;
    private int ticksUntilNext = TICKS_BETWEEN_ITEMS;
    private Item iceCube;            // null while the fridge is empty
    private int ticksUntilIceCube;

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
        ticksUntilIceCube--;
        if (iceCube == null && ticksUntilIceCube <= 0) {
            iceCube = new Item(++lastId, Item.Kind.FREEZE, MIDDLE_OF_FRIDGE.x(), MIDDLE_OF_FRIDGE.y());
        }
        for (Player player : players) {
            if (player.isKnockedOut()) continue;
            items.removeIf(item -> tryToTake(item, player));
            takeIceCube(player);
        }
    }

    private void takeIceCube(Player player) {
        if (iceCube == null || !tryToTake(iceCube, player)) return;
        iceCube = null;
        ticksUntilIceCube = TICKS_TO_NEXT_ICE_CUBE;
    }

    List<Item> all() {
        List<Item> all = new ArrayList<>(items);
        if (iceCube != null) all.add(iceCube);
        return all;
    }

    void clear() {
        items.clear();
        ticksUntilNext = TICKS_BETWEEN_ITEMS;
        iceCube = null;
        ticksUntilIceCube = 0;
    }

    private void addItem() {
        Item.Kind kind = RANDOM_KINDS.get(random.nextInt(RANDOM_KINDS.size()));
        List<Place> free = placesFor(kind).stream().filter(this::isFree).toList();
        if (free.isEmpty()) return;   // for example, there is still bread in the toaster
        Place place = free.get(random.nextInt(free.size()));
        items.add(new Item(++lastId, kind, place.x(), place.y()));
    }

    private static List<Place> placesFor(Item.Kind kind) {
        return switch (kind) {
            case PAN -> PAN_PLACES;
            case TOAST -> TOAST_PLACES;
            default -> PLACES;
        };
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
