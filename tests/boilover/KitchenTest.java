package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

class KitchenTest {
    private final Player player = new Player(1);

    @Test
    void theBrowserHasTheSameJars() throws Exception {
        Matcher matcher = Pattern.compile("\\{ x: (\\d+), y: (\\d+), colour").matcher(Files.readString(Path.of("client/jars.js")));
        List<Kitchen.Jar> inBrowser = new ArrayList<>();
        while (matcher.find()) {
            inBrowser.add(new Kitchen.Jar(Double.parseDouble(matcher.group(1)), Double.parseDouble(matcher.group(2))));
        }
        assertEquals(Kitchen.JARS, inBrowser);
    }

    @Test
    void aShotBreaksAJarWhichComesBackLater() {
        Jars jars = new Jars(new Random(7));
        Items items = new Items(new Random(7));
        Shot shot = new Shot(1, player, Weapon.DROP, 0);
        shot.x = Kitchen.JARS.get(3).x() + 10;
        shot.y = Kitchen.JARS.get(3).y() - 20;
        jars.step(List.of(shot), items);
        assertEquals(List.of(3), jars.broken());
        for (int i = 0; i < Jars.TICKS_UNTIL_BACK; i++) jars.step(List.of(), items);
        assertTrue(jars.broken().isEmpty());
    }

    @Test
    void someJarsHaveAnItemInside() {
        Random random = new Random(7);
        int found = 0;
        for (int i = 0; i < 100; i++) {
            Jars jars = new Jars(random);
            Items items = new Items(random);
            Shot shot = new Shot(1, player, Weapon.DROP, 0);
            shot.x = Kitchen.JARS.get(0).x();
            shot.y = Kitchen.JARS.get(0).y() - 20;
            jars.step(List.of(shot), items);
            found += items.all().size();
        }
        assertTrue(found > 25 && found < 75, "items: " + found);
    }

    private static List<Player> people(int count) {
        List<Player> people = new ArrayList<>();
        for (int id = 1; id <= count; id++) people.add(new Player(id));
        return people;
    }

    private static void playNextRound(Fight fight, List<Player> players) {
        int round = fight.round();
        players.getFirst().score = 100;
        for (int i = 0; i < 60 * 60 * 5 && fight.round() == round; i++) fight.step(players);
        assertEquals(round + 1, fight.round());
    }

    @Test
    void theOldKitchenOpensInTheNextRoundForSixPeople() {
        Fight fight = new Fight(new Random(7), GameLength.MINUTES_3);
        List<Player> players = people(Fight.PEOPLE_FOR_LARGE_KITCHEN);
        fight.step(players);
        assertEquals(Kitchen.SMALL_WIDTH, fight.kitchenWidth());   // not in the middle of a round
        playNextRound(fight, players);
        assertEquals(Kitchen.WORLD_WIDTH, fight.kitchenWidth());
        assertTrue(players.stream().allMatch(one -> one.kitchenWidth == Kitchen.WORLD_WIDTH));
        assertTrue(players.stream().anyMatch(one -> one.x > Kitchen.SMALL_WIDTH));

        players.removeLast();
        playNextRound(fight, players);
        assertEquals(Kitchen.SMALL_WIDTH, fight.kitchenWidth());
        assertTrue(players.stream().allMatch(one -> one.x < Kitchen.SMALL_WIDTH));
    }

    @Test
    void botsDoNotOpenTheOldKitchen() {
        Fight fight = new Fight(new Random(7), GameLength.MINUTES_3);
        List<Player> players = people(5);
        players.add(new Player(100, true, "Bot"));
        playNextRound(fight, players);
        assertEquals(Kitchen.SMALL_WIDTH, fight.kitchenWidth());
    }

    @Test
    void itemsAreInTheOldKitchenOnlyWhenItIsOpen() {
        Items items = new Items(new Random(7));
        assertEquals(0, itemsInOldKitchen(items));
        items.restart(Kitchen.WORLD_WIDTH, Difficulty.LEVEL_1);
        assertTrue(itemsInOldKitchen(items) > 0);
    }

    private static int itemsInOldKitchen(Items items) {
        int count = 0;
        for (int i = 0; i < 40; i++) {
            for (int tick = 0; tick < Items.TICKS_BETWEEN_ITEMS; tick++) items.step(List.of());
            count += (int) items.all().stream().filter(item -> item.x() > Kitchen.SMALL_WIDTH).count();
            Player taker = new Player(1);
            Item first = items.all().getFirst();
            taker.x = first.x() - Player.WIDTH / 2;
            taker.y = first.y() - Player.HEIGHT / 2;
            items.step(List.of(taker));
        }
        return count;
    }

    @Test
    void aMicrowaveSendsYouToTheOtherOneAndThenYouMustWait() {
        goThroughFirstMicrowave();
        assertEquals(2960 + 170, player.x);
        assertTrue(player.vx > 0);   // it flies on in the same direction

        for (int i = 0; i < 100; i++) Movement.step(player, Movement.LEFT);
        assertTrue(player.x < 2960 - Player.WIDTH);   // it is closed, so we flew past
        assertTrue(player.x > 2000);
        while (player.microwaveWait > 0) Movement.step(player, 0);
        for (int i = 0; i < 300 && player.x < 3130 && player.microwaveWait == 0; i++) Movement.step(player, Movement.RIGHT);
        assertEquals(820 + 170, player.x);   // open again
    }

    private void goThroughFirstMicrowave() {
        player.x = 760;
        for (int i = 0; i < 30 && player.microwaveWait == 0; i++) Movement.step(player, Movement.RIGHT);
    }

    @Test
    void aMicrowaveThatOpensDoesNotTakeAKettleInFrontOfIt() {
        goThroughFirstMicrowave();
        player.x = 3020;
        player.vx = 0;
        while (player.microwaveWait > 0) Movement.step(player, 0);
        for (int i = 0; i < 60; i++) Movement.step(player, Movement.RIGHT);
        assertEquals(0, player.microwaveWait);
        assertTrue(player.x > 3130);
    }

    @Test
    void youCanStandOnAMicrowave() {
        player.x = 860;
        player.y = 440;
        for (int i = 0; i < 60; i++) Movement.step(player, 0);
        assertEquals(500 - Player.HEIGHT, player.y);
        assertTrue(player.onGround);
    }
}
