package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class FightTest {
    private final Fight fight = new Fight();
    private final Player shooter = new Player(1);
    private final Player target = new Player(2);
    private final List<Player> players = List.of(shooter, target);

    @BeforeEach
    void placePlayers() {
        shooter.isNew = false;
        target.isNew = false;
        shooter.safeTicks = 0;
        target.safeTicks = 0;
        shooter.x = 400;
        target.x = 600;
    }

    private void shootAndWait() {
        shooter.shotFired = true;
        fight.step(players);
        shooter.shotFired = false;
        for (int i = 0; i < 40; i++) fight.step(players);
    }

    @Test
    void aShotHeatsAndPushesTheTarget() {
        shootAndWait();
        assertEquals(1, target.heat);
        assertTrue(target.vx > 0);
        assertEquals(0, shooter.heat);
        assertTrue(fight.shots().isEmpty());
    }

    @Test
    void aShotMissesBehindTheShooterOrTooFarAway() {
        target.x = 200;
        shootAndWait();
        target.x = 1100;
        shootAndWait();
        assertEquals(0, target.heat);
    }

    @Test
    void theFridgeStopsAShot() {
        shooter.x = 1100;
        target.x = 1320;
        shootAndWait();
        assertEquals(0, target.heat);
    }

    @Test
    void aSafePlayerCannotBeHit() {
        target.safeTicks = 100;
        shootAndWait();
        assertEquals(0, target.heat);
    }

    @Test
    void threeHitsKnockOutAndThenThePlayerComesBack() {
        for (int i = 0; i < 3; i++) shootAndWait();
        assertTrue(target.isKnockedOut());
        assertEquals(1, shooter.score);
        for (int i = 0; i < Fight.RESPAWN_TICKS; i++) fight.step(players);
        assertFalse(target.isKnockedOut());
        assertEquals(0, target.heat);
        assertTrue(target.isSafe());
    }

    @Test
    void newPlayersStartApart() {
        shooter.isNew = true;
        target.isNew = true;
        fight.step(players);
        assertTrue(Math.abs(shooter.x - target.x) > 1000);
        assertTrue(target.isSafe());
    }

    private void winTheRound() {
        shooter.score = Fight.POINTS_TO_WIN - 1;
        target.heat = Fight.HITS_TO_BOIL_OVER - 1;
        shootAndWait();
        assertSame(shooter, fight.winner());
    }

    @Test
    void aNewRoundStartsByItself() {
        winTheRound();
        for (int i = 0; i < Fight.LONGEST_PAUSE_TICKS; i++) fight.step(players);
        assertNull(fight.winner());
        assertEquals(0, fight.secondsToNextRound());
        assertEquals(0, shooter.score);
        assertFalse(target.isKnockedOut());
    }

    @Test
    void aNewRoundStartsAtOnceWhenEveryoneWantsAReplay() {
        winTheRound();
        shooter.buttons = Fight.REPLAY;
        fight.step(players);
        assertSame(shooter, fight.winner());   // still waiting for the other player
        target.buttons = Fight.REPLAY;
        fight.step(players);
        assertNull(fight.winner());
    }

    @Test
    void botsDoNotHoldUpAReplay() {
        winTheRound();
        shooter.buttons = Fight.REPLAY;
        fight.step(List.of(shooter, new Player(100, true, "Bot 1")));
        assertNull(fight.winner());
    }
}
