package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import org.junit.jupiter.api.Test;

class BotTest {
    private static final int GAMES_TO_COMPARE = 20;
    private static final int LONGEST_STUCK = 5 * Room.TICKS_PER_SECOND;
    private static final double SMALL_MOVE = 30;

    /** Plays bots against each other for 15 minutes of game time. The seed makes every run the same. */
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
        int[] stuckTicks = new int[bots.size()];
        double[] placeBefore = new double[bots.size()];
        int longest = 0;
        for (int tick = 0; tick < 15 * 60 * 60; tick++) {
            playOneTick(bots, players, fight);
            for (int i = 0; i < bots.size(); i++) {
                Player player = players.get(i);
                boolean wantsToMove = (player.buttons & (Movement.LEFT | Movement.RIGHT)) != 0;
                boolean hasMoved = Math.abs(player.x - placeBefore[i]) > SMALL_MOVE;
                if (!wantsToMove || hasMoved || player.isKnockedOut()) {
                    placeBefore[i] = player.x;
                    stuckTicks[i] = 0;
                }
                longest = Math.max(longest, ++stuckTicks[i]);
            }
            boolean isWon = fight.winner() != null;
            if (isWon && !wasWon) rounds++;
            wasWon = isWon;
        }
        System.out.println("Longest time that a bot was stuck: " + longest + " ticks");
        assertTrue(rounds >= 3, "rounds finished: " + rounds);
        assertTrue(longest < LONGEST_STUCK, "stuck for " + longest + " ticks");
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

    @Test
    void aDryBotFillsUpBeforeItFliesOverTheFridge() {
        Player player = new Player(101, true, "Bot");
        Player target = new Player(1);
        Fight fight = new Fight(new Random(7), GameLength.MINUTES_12);
        fight.step(List.of(player, target));   // the first step moves everyone to a starting place
        player.x = 1296;   // the right side of the fridge
        target.x = 400;
        List<Bot> bots = List.of(new Bot(player, BotLevel.NORMAL, new Random(7)));
        while ((player.buttons & Movement.FLY) == 0) playOneTick(bots, List.of(player, target), fight);
        player.water = 0;   // the tank is empty while it still presses fly
        int ticks = 0;
        while (player.x > 1290 && ticks < 10 * Room.TICKS_PER_SECOND) {
            playOneTick(bots, List.of(player, target), fight);
            ticks++;
        }
        assertTrue(ticks < 6 * Room.TICKS_PER_SECOND, "beside the fridge for " + ticks + " ticks");
    }

    private static void playOneTick(List<Bot> bots, List<Player> players, Fight fight) {
        for (Bot bot : bots) bot.player.buttons = bot.chooseButtons(players, fight, 1);
        for (Player player : players) if (!player.isKnockedOut()) player.move();
        Spacing.slideApart(players);
        fight.step(players);
    }
}
