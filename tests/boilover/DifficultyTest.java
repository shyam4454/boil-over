package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import org.junit.jupiter.api.Test;

class DifficultyTest {
    private static final int FIVE_MINUTES = 5 * 60 * Room.TICKS_PER_SECOND;
    private static final int TEN_MINUTES = 2 * FIVE_MINUTES;

    /** A fight that has already had enough rounds for this level. */
    private static Fight fightAt(int level, Random random, List<Player> players) {
        Fight fight = new Fight(random, GameLength.MINUTES_12);
        for (int i = 1; i < level; i++) fight.startNewRound(players);
        return fight;
    }

    @Test
    void eachRoundIsOneLevelHigherUntilTheLast() {
        Player player = new Player(1);
        Fight fight = new Fight(new Random(7), GameLength.POINTS_10);
        for (int level : new int[] {1, 2, 3, 4, 5, 5}) {
            assertEquals(level, fight.difficulty().level());
            fight.startNewRound(List.of(player));
        }
        assertEquals(Difficulty.LEVEL_5.waterUse, player.waterUse);
    }

    @Test
    void theStoveIsHotMoreOften() {
        assertTrue(hotTicks(5) > hotTicks(1) * 4 / 3);
    }

    private static int hotTicks(int level) {
        List<Player> players = List.of(new Player(1));
        Fight fight = fightAt(level, new Random(7), players);
        int hot = 0;
        for (int i = 0; i < TEN_MINUTES; i++) {
            fight.step(players);
            if (fight.stoveState() == Stove.State.HOT) hot++;
        }
        return hot;
    }

    @Test
    void helpIsRarerAndSodaCansAreMoreCommon() {
        assertTrue(countItems(5, Item.Kind.ICE) * 2 < countItems(1, Item.Kind.ICE));
        assertTrue(countItems(5, Item.Kind.SODA) > countItems(1, Item.Kind.SODA) * 3 / 2);
    }

    private static int countItems(int level, Item.Kind kind) {
        Items items = new Items(new Random(7));
        int count = 0;
        for (int i = 0; i < 1000; i++) {
            items.restart(Kitchen.SMALL_WIDTH, Difficulty.values()[level - 1]);
            for (int tick = 0; tick < Items.TICKS_BETWEEN_ITEMS; tick++) items.step(List.of());
            count += (int) items.all().stream().filter(item -> item.kind() == kind).count();
        }
        return count;
    }

    @Test
    void botsGetSmarterButEasyBotsStayEasier() {
        assertTrue(shareOfPoints(BotLevel.NORMAL, 5, BotLevel.NORMAL, 1) > 0.58);
        assertTrue(shareOfPoints(BotLevel.EASY, 5, BotLevel.EASY, 1) > 0.58);
        assertTrue(shareOfPoints(BotLevel.EASY, 5, BotLevel.NORMAL, 5) < 0.42);
    }

    /** Two bots against two others, in several games. The part of all points that the first two got, from 0 to 1. */
    private static double shareOfPoints(BotLevel level, int skill, BotLevel otherLevel, int otherSkill) {
        double points = 0;
        double allPoints = 0;
        for (int seed = 0; seed < 8; seed++) {
            Random random = new Random(seed);
            List<Player> players = new ArrayList<>();
            for (int id = 1; id <= 4; id++) players.add(new Player(id, true, "Bot"));
            List<Bot> bots = new ArrayList<>();
            for (Player player : players) bots.add(new Bot(player, player.id <= 2 ? level : otherLevel, random));
            Fight fight = fightAt(3, random, players);
            for (int tick = 0; tick < FIVE_MINUTES; tick++) {
                for (Bot bot : bots) bot.player.buttons = bot.chooseButtons(players, fight, bot.player.id <= 2 ? skill : otherSkill);
                for (Player player : players) if (!player.isKnockedOut()) player.move();
                fight.step(players);
            }
            for (Player player : players) {
                allPoints += player.score;
                if (player.id <= 2) points += player.score;
            }
        }
        return points / allPoints;
    }

    @Test
    void aGoodBotFliesOverAShot() {
        Player botPlayer = new Player(100, true, "Bot");
        Player shooter = new Player(1);
        List<Player> players = List.of(shooter, botPlayer);
        Fight fight = fightAt(5, new Random(7), players);
        shooter.x = 300;
        botPlayer.x = 480;
        shooter.safeTicks = 0;
        shooter.shotFired = true;
        fight.step(players);
        Bot bot = new Bot(botPlayer, BotLevel.NORMAL, new Random(7));
        int buttons = 0;
        for (int i = 0; i <= BotLevel.NORMAL.thinkTicks(1); i++) buttons = bot.chooseButtons(players, fight, 5);
        assertTrue((buttons & Movement.FLY) != 0);
    }
}
