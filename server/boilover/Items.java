package boilover;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.random.RandomGenerator;

/** Puts items in the kitchen and gives them to the first kettle that touches them. */
final class Items {
    static final int TICKS_BETWEEN_ITEMS = 4 * Room.TICKS_PER_SECOND;
    static final int MOST_ITEMS = 5;
    static final int MOST_ITEMS_IN_LARGE_KITCHEN = 7;
    static final int LID_BLOCKS = 4;   // shots that one lid stops
    static final int WEAPON_TICKS = 8 * Room.TICKS_PER_SECOND;

    static final int SODA_TICKS = 20 * Room.TICKS_PER_SECOND;   // longer, so that you can carry it to a good place
    static final int TACKS_TICKS = 4 * Room.TICKS_PER_SECOND;   // shorter, because they are so strong

    static final int TICKS_TO_NEXT_ICE_CUBE = 12 * Room.TICKS_PER_SECOND;
    static final int TICKS_TO_NEXT_TACKS = 20 * Room.TICKS_PER_SECOND;

    private record Place(double x, double y) {
    }

    /** One on each shelf and rail, and one on the worktop. Reaching most of them costs water. */
    private static final List<Place> PLACES = List.of(
        above(220, 306), above(644, 414), above(1033, 262), above(1400, Kitchen.GROUND),
        above(905, 500), above(1540, 306), above(1924, 414), above(2325, 262),
        above(2770, 420), above(3045, 500), above(3330, 330), above(3675, 250),
        above(4180, 300), above(4458, 420), above(4490, 190), above(4698, 520), above(4910, 330));

    /** Lids hang on the pan rails, so a lid can only be found there. */
    private static final List<Place> LID_PLACES = List.of(above(644, 414), above(1924, 414), above(2770, 420), above(4458, 420));

    /** Bread pops out of the toaster, which client/decorations.js draws. */
    private static final List<Place> TOAST_PLACES = List.of(above(1074, Kitchen.GROUND - 91));

    /** Soap lies at the sinks. */
    private static final List<Place> SOAP_PLACES =
        List.of(above(210, Kitchen.GROUND), above(2460, Kitchen.GROUND), above(3680, Kitchen.GROUND),
            above(4860, Kitchen.GROUND));

    private static final Place MIDDLE_OF_FRIDGE = new Place(1248, 525);
    private static final Place PICTURE_SHELF = above(1545, 470);

    /** These have a place and a clock of their own, so they are not random items. */
    private static final Set<Item.Kind> SPECIAL_KINDS = EnumSet.of(Item.Kind.FREEZE, Item.Kind.TACKS);
    private static final List<Item.Kind> RANDOM_KINDS =
        Arrays.stream(Item.Kind.values()).filter(kind -> !SPECIAL_KINDS.contains(kind)).toList();

    private static final List<Item.Kind> JAR_KINDS = RANDOM_KINDS.stream().filter(kind -> placesFor(kind) == PLACES).toList();

    /** An item that always comes back at the same place, some time after somebody has taken it. */
    private static final class SpecialItem {
        final Item.Kind kind;
        final Place place;
        final int firstWait;
        final int ticksBetween;
        Item item;            // null while nobody can take it
        int ticksUntilNext;

        SpecialItem(Item.Kind kind, Place place, int firstWait, int ticksBetween) {
            this.kind = kind;
            this.place = place;
            this.firstWait = firstWait;
            this.ticksBetween = ticksBetween;
            restart();
        }

        void restart() {
            item = null;
            ticksUntilNext = firstWait;
        }
    }

    private final RandomGenerator random;
    private final List<Item> items = new ArrayList<>();
    private long lastId;
    private int ticksUntilNext = TICKS_BETWEEN_ITEMS;
    private double kitchenWidth = Kitchen.SMALL_WIDTH;
    private double helpChance = Difficulty.LEVEL_1.helpChance;
    private final List<SpecialItem> specialItems = List.of(
        new SpecialItem(Item.Kind.FREEZE, MIDDLE_OF_FRIDGE, 0, TICKS_TO_NEXT_ICE_CUBE),
        new SpecialItem(Item.Kind.TACKS, PICTURE_SHELF, TICKS_TO_NEXT_TACKS / 2, TICKS_TO_NEXT_TACKS));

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
            if (items.size() < mostItems()) addItem();
        }
        for (SpecialItem special : specialItems) bringBack(special);
        for (Player player : players) {
            if (player.isKnockedOut() || player.isInBubble()) continue;
            items.removeIf(item -> tryToTake(item, player));
            for (SpecialItem special : specialItems) takeSpecial(special, player);
        }
    }

    private void bringBack(SpecialItem special) {
        if (special.item != null) return;
        special.ticksUntilNext--;
        if (special.ticksUntilNext > 0) return;
        special.item = new Item(++lastId, special.kind, special.place.x(), special.place.y());
    }

    private static void takeSpecial(SpecialItem special, Player player) {
        if (special.item == null || !tryToTake(special.item, player)) return;
        special.item = null;
        special.ticksUntilNext = special.ticksBetween;
    }

    List<Item> all() {
        List<Item> all = new ArrayList<>(items);
        for (SpecialItem special : specialItems) {
            if (special.item != null) all.add(special.item);
        }
        return all;
    }

    private int mostItems() {
        return kitchenWidth > Kitchen.SMALL_WIDTH ? MOST_ITEMS_IN_LARGE_KITCHEN : MOST_ITEMS;
    }

    /** For a new round, in a kitchen that may be larger or smaller than before. */
    void restart(double newKitchenWidth, Difficulty difficulty) {
        kitchenWidth = newKitchenWidth;
        helpChance = difficulty.helpChance;
        clear();
    }

    void clear() {
        items.clear();
        ticksUntilNext = TICKS_BETWEEN_ITEMS;
        specialItems.forEach(SpecialItem::restart);
    }

    /** Only things that fit in a jar, and that are not found at one special place. */
    void dropFromJar(double x, double shelf) {
        Place place = above(x, shelf);
        if (!isFree(place)) return;
        Item.Kind kind = chooseKind(JAR_KINDS);
        items.add(new Item(++lastId, kind, place.x(), place.y()));
    }

    /** In a hard round, some of the things that help become a danger. */
    private Item.Kind chooseKind(List<Item.Kind> kinds) {
        Item.Kind kind = kinds.get(random.nextInt(kinds.size()));
        boolean isHelp = kind == Item.Kind.WATER || kind == Item.Kind.ICE;
        return isHelp && random.nextDouble() >= helpChance ? Item.Kind.SODA : kind;
    }

    private void addItem() {
        Item.Kind kind = chooseKind(RANDOM_KINDS);
        List<Place> free = placesFor(kind).stream().filter(place -> place.x() < kitchenWidth && isFree(place)).toList();
        if (free.isEmpty()) return;   // for example, there is still bread in the toaster
        Place place = free.get(random.nextInt(free.size()));
        items.add(new Item(++lastId, kind, place.x(), place.y()));
    }

    private static List<Place> placesFor(Item.Kind kind) {
        return switch (kind) {
            case LID -> LID_PLACES;
            case TOAST -> TOAST_PLACES;
            case SOAP -> SOAP_PLACES;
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
            case LID -> player.lidBlocks = LID_BLOCKS;
            default -> {
                int ticks = switch (item.kind()) {
                    case TACKS -> TACKS_TICKS;
                    case SODA -> SODA_TICKS;
                    default -> WEAPON_TICKS;
                };
                Weapon weapon = item.kind().weapon;
                player.takeWeapon(weapon, ticks, weapon.shotsInItem());
            }
        }
        return true;
    }
}
