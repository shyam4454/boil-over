package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.EnumSet;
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
        for (int i = 0; i < 10; i++) waitForNextItem(List.of());
        assertEquals(Items.MOST_ITEMS, items.all().size());
    }

    @Test
    void eachKindOfItemHelpsThePlayerWhoTakesIt() {
        Set<Item.Kind> seen = EnumSet.noneOf(Item.Kind.class);
        for (int i = 0; i < 60; i++) {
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
        assertEquals(EnumSet.allOf(Item.Kind.class), seen);
    }
}
