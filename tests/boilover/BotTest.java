package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import org.junit.jupiter.api.Test;

class BotTest {
    private static final int GAMES_TO_COMPARE = 20;

    /** Plays bots against each other for ten minutes of game time. The seed makes every run the same. */
    @Test
    void botsFightAndNeverGetStuckForLong() {
        List<Bot> bots = new ArrayList<>();
        List<Player> players = new ArrayList<>();
        Random random = new Random(7);
        for (int i = 0; i < 4; i++) {
            Player player = new Player(i + 1, true, "Bot");
            player.x = 200 + 600 * i;
            players.add(player);
            bots.add(new Bot(player, BotLevel.NORMAL, random));
        }
        Fight fight = new Fight(random, GameLength.POINTS_10);
        int rounds = 0;
        boolean wasWon = false;
        for (int tick = 0; tick < 10 * 60 * 60; tick++) {
            for (Bot bot : bots) bot.player.buttons = bot.chooseButtons(players, fight, 1);
            for (Player player : players) if (!player.isKnockedOut()) player.move();
            fight.step(players);
            boolean isWon = fight.winner() != null;
            if (isWon && !wasWon) rounds++;
            wasWon = isWon;
        }
        assertTrue(rounds >= 3, "rounds finished: " + rounds);
    }

    /** One game can be lucky, so this adds up many games. */
    private static int timesBoiledOverInAllGames(BotLevel level) {
        int times = 0;
        for (int seed = 0; seed < GAMES_TO_COMPARE; seed++) times += timesBoiledOver(level, new Random(seed));
        return times;
    }

    /** How often four bots boil over somebody who never moves, in ten minutes of game time. */
    private static int timesBoiledOver(BotLevel level, Random random) {
        Player idle = new Player(1);
        Bots bots = new Bots(level, random);
        Fight fight = new Fight(random, GameLength.POINTS_10);
        int times = 0;
        for (int tick = 0; tick < 10 * 60 * 60; tick++) {
            List<Player> everyone = new ArrayList<>(List.of(idle));
            everyone.addAll(bots.play(everyone, fight));
            for (Player player : everyone) if (!player.isKnockedOut()) player.move();
            boolean wasKnockedOut = idle.isKnockedOut();
            fight.step(everyone);
            if (idle.isKnockedOut() && !wasKnockedOut) times++;
        }
        return times;
    }

    @Test
    void easyBotsAreMuchLessDangerous() {
        int easy = timesBoiledOverInAllGames(BotLevel.EASY);
        int normal = timesBoiledOverInAllGames(BotLevel.NORMAL);
        System.out.println("Idle player boiled over: easy " + easy + ", normal " + normal);
        assertTrue(easy * 3 < normal * 2, "easy " + easy + ", normal " + normal);
    }

    @Test
    void everyKettleHasItsOwnColour() {
        int colours = 6;   // in client/kettle.js
        for (int people = 1; people <= colours; people++) {
            List<Player> everyone = new ArrayList<>();
            for (int id = 1; id <= people; id++) everyone.add(new Player(id));
            everyone.addAll(new Bots(BotLevel.EASY, new Random(7)).play(everyone, new Fight(new Random(7), GameLength.POINTS_10)));
            long different = everyone.stream().map(player -> player.id % colours).distinct().count();
            assertEquals(everyone.size(), different);
        }
    }

    @Test
    void botsFillEmptyPlacesAndLeaveWhenPeopleJoin() {
        Bots bots = new Bots(BotLevel.EASY, new Random(7));
        assertEquals(4, bots.play(List.of(new Player(1)), new Fight(new Random(7), GameLength.POINTS_10)).size());
        assertEquals(3, bots.play(List.of(new Player(1), new Player(2)), new Fight(new Random(7), GameLength.POINTS_10)).size());
        assertEquals(0, new Bots(BotLevel.NONE, new Random(7)).play(List.of(new Player(1)), new Fight(new Random(7), GameLength.POINTS_10)).size());
    }

    /** The ice cube is inside the fridge, and only a kettle at its side can take it. */
    @Test
    void comesDownFromTheFridgeToTakeTheIceCube() {
        Fight fight = new Fight(new Random(7), GameLength.MINUTES_3);
        Player botPlayer = new Player(100, true, "Bot");
        Player human = new Player(1);
        List<Player> players = List.of(botPlayer, human);
        fight.step(players);   // brings the ice cube
        botPlayer.x = 1220;
        botPlayer.y = Kitchen.FRIDGE.y() - Player.HEIGHT;
        human.x = 2000;
        Bot bot = new Bot(botPlayer, BotLevel.NORMAL, new Random(7));
        for (int i = 0; i < 5 * Room.TICKS_PER_SECOND && hasIceCube(fight); i++) {
            botPlayer.buttons = bot.chooseButtons(players, fight, 2);
            botPlayer.move();
            fight.step(players);
        }
        assertFalse(hasIceCube(fight), "still at " + botPlayer.x + ", " + botPlayer.y);
    }

    private static boolean hasIceCube(Fight fight) {
        return fight.items().stream().anyMatch(item -> item.kind() == Item.Kind.FREEZE);
    }
}
