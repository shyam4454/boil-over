package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import org.junit.jupiter.api.Test;

class ItemsTest {
    private final Items items = new Items(new Random(7));   // the seed makes every run the same

    private void waitForNextItem(List<Player> players) {
        for (int i = 0; i < Items.TICKS_BETWEEN_ITEMS; i++) items.step(players);
    }

    @Test
    void thereAreNeverTooManyItems() {
        for (int i = 0; i < 30; i++) waitForNextItem(List.of());
        assertEquals(Items.MOST_ITEMS + 2, items.all().size());   // and the ice cube and the tacks
    }

    @Test
    void pansHangOnTheRailsAndBreadIsInTheToaster() {
        Set<Double> panPlaces = new HashSet<>();
        Set<Double> toastPlaces = new HashSet<>();
        for (int round = 0; round < 100; round++) {
            items.clear();
            for (int i = 0; i < Items.MOST_ITEMS; i++) waitForNextItem(List.of());
            for (Item item : items.all()) {
                if (item.kind() == Item.Kind.LID) panPlaces.add(item.x());
                if (item.kind() == Item.Kind.TOAST) toastPlaces.add(item.x());
            }
        }
        assertEquals(Set.of(644.0, 1924.0, 2770.0), panPlaces);
        assertEquals(Set.of(1074.0), toastPlaces);
    }

    @Test
    void aKettleThatTouchesTheFridgeTakesTheIceCube() {
        Player player = new Player(1);
        player.x = 1200 - Player.WIDTH;   // stands against the left side of the fridge
        items.step(List.of(player));
        assertEquals(Weapon.FREEZE, player.weapon);
        assertTrue(items.all().isEmpty());
        for (int i = 0; i < Items.TICKS_TO_NEXT_ICE_CUBE; i++) items.step(List.of());
        assertTrue(items.all().stream().anyMatch(item -> item.kind() == Item.Kind.FREEZE));
    }

    @Test
    void tacksComeBackOnThePictureShelfAndLastOnlyAShortTime() {
        for (int i = 0; i < Items.TICKS_TO_NEXT_TACKS; i++) items.step(List.of());
        Item tacks = items.all().stream().filter(item -> item.kind() == Item.Kind.TACKS).findFirst().orElseThrow();
        Player player = new Player(1);
        player.x = tacks.x() - Player.WIDTH / 2;
        player.y = 470 - Player.HEIGHT;   // stands on the picture shelf
        items.step(List.of(player));
        assertEquals(Weapon.TACKS, player.weapon);
        assertEquals(Items.TACKS_TICKS, player.weaponTicks);
        assertTrue(!items.all().contains(tacks));
    }

    @Test
    void eachKindOfItemHelpsThePlayerWhoTakesIt() {
        Set<Item.Kind> seen = EnumSet.noneOf(Item.Kind.class);
        for (int i = 0; i < 200; i++) {   // enough to find every kind
            waitForNextItem(List.of());
            Item item = items.all().getFirst();
            Player player = new Player(1);
            player.x = item.x() - Player.WIDTH / 2;
            player.y = item.y() - Player.HEIGHT / 2;
            player.water = 10;
            player.heat = 2;
            items.step(List.of(player));

            assertTrue(!items.all().contains(item));
            assertEquals(item.kind() == Item.Kind.WATER ? 100 : 10, player.water);
            assertEquals(item.kind() == Item.Kind.ICE ? 0 : 2, player.heat);
            assertEquals(item.kind().weapon != null, player.weaponTicks > 0);
            seen.add(item.kind());
        }
        assertEquals(EnumSet.complementOf(EnumSet.of(Item.Kind.FREEZE, Item.Kind.TACKS)), seen);
    }
}
