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
            bots.add(new Bot(player, random));
        }
        Fight fight = new Fight();
        int rounds = 0;
        boolean wasWon = false;
        for (int tick = 0; tick < 10 * 60 * 60; tick++) {
            for (Bot bot : bots) bot.player.buttons = bot.chooseButtons(players);
            for (Player player : players) if (!player.isKnockedOut()) Movement.step(player, player.buttons);
            fight.step(players);
            boolean isWon = fight.winner() != null;
            if (isWon && !wasWon) rounds++;
            wasWon = isWon;
        }
        assertTrue(rounds >= 3, "rounds finished: " + rounds);
    }

    @Test
    void botsFillEmptyPlacesAndLeaveWhenPeopleJoin() {
        Bots bots = new Bots(true);
        assertEquals(3, bots.play(List.of(new Player(1))).size());
        assertEquals(2, bots.play(List.of(new Player(1), new Player(2))).size());
        assertEquals(0, new Bots(false).play(List.of(new Player(1))).size());
    }
}
