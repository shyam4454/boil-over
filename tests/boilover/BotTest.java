package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import org.junit.jupiter.api.Test;

class BotTest {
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
        Fight fight = new Fight();
        int rounds = 0;
        boolean wasWon = false;
        for (int tick = 0; tick < 10 * 60 * 60; tick++) {
            for (Bot bot : bots) bot.player.buttons = bot.chooseButtons(players, fight.stoveState());
            for (Player player : players) if (!player.isKnockedOut()) Movement.step(player, player.buttons);
            fight.step(players);
            boolean isWon = fight.winner() != null;
            if (isWon && !wasWon) rounds++;
            wasWon = isWon;
        }
        assertTrue(rounds >= 3, "rounds finished: " + rounds);
    }

    /** How often four bots boil over somebody who never moves, in ten minutes of game time. */
    private static int timesBoiledOver(BotLevel level) {
        Player idle = new Player(1);
        Bots bots = new Bots(level);
        Fight fight = new Fight();
        int times = 0;
        for (int tick = 0; tick < 10 * 60 * 60; tick++) {
            List<Player> everyone = new ArrayList<>(List.of(idle));
            everyone.addAll(bots.play(everyone, fight.stoveState()));
            for (Player player : everyone) if (!player.isKnockedOut()) Movement.step(player, player.buttons);
            boolean wasKnockedOut = idle.isKnockedOut();
            fight.step(everyone);
            if (idle.isKnockedOut() && !wasKnockedOut) times++;
        }
        return times;
    }

    @Test
    void easyBotsAreMuchLessDangerous() {
        int easy = timesBoiledOver(BotLevel.EASY);
        int normal = timesBoiledOver(BotLevel.NORMAL);
        System.out.println("Idle player boiled over: easy " + easy + ", normal " + normal);
        assertTrue(easy * 3 < normal * 2, "easy " + easy + ", normal " + normal);
    }

    @Test
    void botsFillEmptyPlacesAndLeaveWhenPeopleJoin() {
        Bots bots = new Bots(BotLevel.EASY);
        assertEquals(4, bots.play(List.of(new Player(1)), Stove.State.OFF).size());
        assertEquals(3, bots.play(List.of(new Player(1), new Player(2)), Stove.State.OFF).size());
        assertEquals(0, new Bots(BotLevel.NONE).play(List.of(new Player(1)), Stove.State.OFF).size());
    }
}
