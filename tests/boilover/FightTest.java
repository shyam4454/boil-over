package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Random;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class FightTest {
    private final Fight fight = new Fight(new Random(7), GameLength.POINTS_10);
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

    /** Puts a kettle somewhere as if it had been standing there for a while. */
    private static void place(Player player, double x) {
        player.x = x;
        for (int i = 0; i <= Player.PLACES_REMEMBERED; i++) player.rememberPlace();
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
        assertEquals(Fight.HEAT_PER_HIT, target.heat);
        assertTrue(target.vx > 0);
        assertEquals(0, shooter.heat);
        assertTrue(fight.shots().isEmpty());
    }

    @Test
    void theClosestKettleTakesTheHit() {
        Player front = new Player(3);   // it joined last
        front.isNew = false;
        front.safeTicks = 0;
        place(front, 590);
        place(target, 600);
        List<Player> all = List.of(shooter, target, front);
        shooter.shotFired = true;
        fight.step(all);
        shooter.shotFired = false;
        for (int i = 0; i < 40; i++) fight.step(all);
        assertEquals(Fight.HEAT_PER_HIT, front.heat);
        assertEquals(0, target.heat);
    }

    @Test
    void aLidInFrontAlsoProtectsTheKettleBehind() {
        Player front = new Player(3);
        front.isNew = false;
        front.safeTicks = 0;
        front.lidBlocks = 1;
        front.facing = -1;   // looks at the shooter
        place(front, 590);
        place(target, 600);
        List<Player> all = List.of(shooter, target, front);
        shooter.shotFired = true;
        fight.step(all);
        shooter.shotFired = false;
        for (int i = 0; i < 40; i++) fight.step(all);
        assertEquals(0, front.heat);
        assertEquals(0, target.heat);
        assertEquals(Fight.HEAT_PER_HIT, shooter.heat);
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
    void aTripleShotFiresThreeDrops() {
        shooter.weapon = Weapon.TRIPLE;
        shooter.weaponTicks = 10;
        shooter.shotFired = true;
        fight.step(players);
        assertEquals(3, fight.shots().size());
    }

    @Test
    void aHeavyShotCountsAsTwoHits() {
        shooter.weapon = Weapon.HEAVY;
        shooter.weaponTicks = 100;
        shootAndWait();
        assertEquals(2 * Fight.HEAT_PER_HIT, target.heat);
    }

    @Test
    void aBouncyShotStaysAboveTheWorktop() {
        shooter.x = 1400;   // nothing solid is in the way from here
        Shot shot = new Shot(1, shooter, Weapon.BOUNCY, Weapon.BOUNCY.startSpeedsY[0]);
        int ticks = 0;
        while (!shot.isFinished() && shot.x < 2100) {
            shot.move();
            ticks++;
            assertTrue(shot.y + Weapon.BOUNCY.radius <= Kitchen.GROUND, "tick " + ticks);
        }
        assertTrue(shot.x >= 2100, "it stopped at " + shot.x);
    }

    @Test
    void onePressFiresThreePeas() {
        shooter.weapon = Weapon.PEAS;
        shooter.weaponTicks = 100;
        shootAndWait();
        assertEquals(3, target.heat);
    }

    @Test
    void aBunchOfGrapesHurtsMoreFromCloseBy() {
        shooter.weapon = Weapon.GRAPES;
        shooter.weaponTicks = 1000;
        target.x = 700;
        shootAndWait();
        int heatFromFarAway = target.heat;
        target.heat = 0;
        target.vx = 0;
        place(target, 480);
        shootAndWait();
        assertTrue(target.heat > heatFromFarAway, target.heat + " and " + heatFromFarAway);
        assertFalse(target.isKnockedOut());   // one bunch is never enough
    }

    @Test
    void aFrozenKettleCannotMoveOrShootForAWhile() {
        shooter.weapon = Weapon.FREEZE;
        shooter.weaponTicks = 100;
        shootAndWait();
        assertEquals(0, target.heat);
        assertTrue(target.frozenTicks > 0);
        assertEquals(Weapon.DROP, shooter.weapon);   // one cube is one shot

        target.buttons = Movement.RIGHT | Movement.SHOOT;
        target.vx = 0;
        double x = target.x;
        while (target.frozenTicks > 0) {
            target.move();
            assertTrue(!target.shotFired);
        }
        assertEquals(x, target.x);
        target.move();
        assertTrue(target.shotFired && target.x > x);
    }

    @Test
    void soapWaitsOnTheGroundAndFlipsWhoeverSlipsOnIt() {
        target.x = 2000;
        shooter.weapon = Weapon.SOAP;
        shooter.weaponTicks = 100;
        shootAndWait();
        for (int i = 0; i < 60; i++) fight.step(players);
        Shot soap = fight.shots().getFirst();
        assertTrue(soap.hasLanded());
        assertEquals(Weapon.DROP, shooter.weapon);   // one soap from one item

        shooter.x = soap.x - Player.WIDTH / 2;
        fight.step(players);
        assertEquals(0, shooter.flippedTicks);       // your own soap does nothing to you

        place(target, soap.x - Player.WIDTH / 2);
        target.lidBlocks = 1;
        target.facing = -1;                          // a pan does not help against something on the ground
        fight.step(players);
        assertEquals(Fight.FLIP_TICKS, target.flippedTicks);
        assertEquals(1, target.heat);
        assertTrue(fight.shots().isEmpty());

        target.buttons = Movement.SHOOT;
        target.move();
        assertFalse(target.shotFired);
    }

    private void trapTarget() {
        shooter.weapon = Weapon.BUBBLE;
        shooter.weaponShots = Weapon.BUBBLE.shotsInItem();
        shooter.weaponTicks = 1000;
        shootAndWait();
        assertTrue(target.isInBubble());
    }

    @Test
    void aBubbleLiftsAKettleToTheCeilingAndThenLetsItFall() {
        trapTarget();
        assertEquals(0, target.heat);
        assertEquals(Weapon.BUBBLE, shooter.weapon);   // there is one more
        target.buttons = Movement.FLY | Movement.SHOOT;
        while (target.isInBubble()) {
            target.move();
            assertFalse(target.shotFired);
        }
        assertTrue(target.y > 40 && target.y < 90, "y is " + target.y);   // near the ceiling, but all of it visible
        target.buttons = 0;
        for (int i = 0; i < 120; i++) target.move();
        assertTrue(target.onGround);
    }

    @Test
    void theSecondBubbleIsTheLastOne() {
        trapTarget();
        shootAndWait();
        assertEquals(Weapon.DROP, shooter.weapon);
    }

    @Test
    void oneShotBoilsATrappedKettleOverEvenWithAPan() {
        trapTarget();
        target.lidBlocks = 4;
        target.facing = -1;
        shooter.weapon = Weapon.PEAS;   // the weakest one
        shootAndWait();
        assertTrue(target.isKnockedOut());
        assertEquals(1, shooter.score);
    }

    /** One drop, while the target stands still on the shooter's screen but has just moved away on the server. */
    private int heatAfterTheTargetMovesAway(int pingMillis) {
        shooter.pingMillis = pingMillis;
        place(target, 460);
        shooter.shotFired = true;
        target.x = 700;
        for (int i = 0; i < 8; i++) {
            fight.step(players);
            shooter.shotFired = false;
        }
        return target.heat;
    }

    @Test
    void aShotHitsWhatTheShooterSawOnTheScreen() {
        assertEquals(Fight.HEAT_PER_HIT, heatAfterTheTargetMovesAway(100));
        Shot shot = fight.endedShots().getFirst();
        assertEquals(target.id, shot.hitId());
        assertEquals(240, shot.targetMovedX(), 0.001);
    }

    @Test
    void aVeryBadConnectionDoesNotHitThePlaceOfLongAgo() {
        shooter.pingMillis = 5000;
        assertEquals(Player.PLACES_REMEMBERED, shooter.screenDelay());
        assertEquals(0, new Player(9, true, "Bot").screenDelay());
    }

    @Test
    void aShotThatOnlyPassesTheCornerMisses() {
        place(target, 600);
        target.y = 300;
        for (int i = 0; i <= Player.PLACES_REMEMBERED; i++) target.rememberPlace();
        Shot shot = new Shot(1, shooter, Weapon.HEAVY, 0);
        double bodyLeft = 604;
        double bodyTop = 304;
        shot.x = bodyLeft - 20;   // the square around the shot touches, but the round shot does not
        shot.y = bodyTop - 20;
        assertFalse(shot.touches(target));
        shot.x = bodyLeft - 15;
        shot.y = bodyTop - 15;
        assertTrue(shot.touches(target));
    }

    private void play(Fight timed, List<Player> everyone, int ticks) {
        for (int i = 0; i < ticks; i++) timed.step(everyone);
    }

    @Test
    void theBestScoreWinsWhenTheTimeIsUp() {
        Fight timed = new Fight(new Random(7), GameLength.MINUTES_3);
        target.score = 30;   // points alone do not end a round with a clock
        play(timed, players, GameLength.MINUTES_3.ticks - 1);
        assertNull(timed.winner());
        assertEquals(1, timed.secondsLeft());
        timed.step(players);
        assertSame(target, timed.winner());

        play(timed, players, Fight.LONGEST_PAUSE_TICKS);
        assertNull(timed.winner());
        assertEquals(180, timed.secondsLeft());   // the next round has all of its time again
    }

    @Test
    void afterATieTheNextPointWins() {
        Fight timed = new Fight(new Random(7), GameLength.MINUTES_3);
        shooter.score = 4;
        target.score = 4;
        play(timed, players, GameLength.MINUTES_3.ticks + 100);
        assertNull(timed.winner());
        assertEquals(0, timed.secondsLeft());
        shooter.score = 5;
        timed.step(players);
        assertSame(shooter, timed.winner());
    }

    @Test
    void theClockWaitsWhileSomebodyIsAlone() {
        Fight timed = new Fight(new Random(7), GameLength.MINUTES_3);
        play(timed, List.of(shooter), GameLength.MINUTES_3.ticks + 100);
        assertNull(timed.winner());
        assertEquals(180, timed.secondsLeft());
    }

    @Test
    void twoTacksBoilAKettleOver() {
        shooter.weapon = Weapon.TACKS;
        shooter.weaponTicks = 1000;
        shootAndWait();
        assertFalse(target.isKnockedOut());
        target.x = 600;
        shootAndWait();
        assertTrue(target.isKnockedOut());
    }

    @Test
    void nobodyCanHideInFrontOfAMicrowave() {
        shooter.x = 2800;
        target.x = 3020;
        shootAndWait();
        assertTrue(target.heat > 0);
    }

    @Test
    void toastFliesOverTheMicrowave() {
        shooter.x = 2760;
        target.x = 3240;
        shooter.weapon = Weapon.TOAST;
        shooter.weaponTicks = 200;
        shootAndWait();
        for (int i = 0; i < 60; i++) fight.step(players);
        assertTrue(target.heat > 0);
    }

    @Test
    void aLidSendsAShotFromTheFrontBack() {
        target.lidBlocks = 1;
        target.facing = -1;   // looks at the shooter
        shootAndWait();
        assertEquals(0, target.heat);
        assertEquals(0, target.lidBlocks);
        assertEquals(Fight.HEAT_PER_HIT, shooter.heat);
    }

    @Test
    void aLidDoesNotProtectTheBack() {
        target.lidBlocks = 1;
        target.facing = 1;
        shootAndWait();
        assertEquals(Fight.HEAT_PER_HIT, target.heat);
        assertEquals(1, target.lidBlocks);
    }

    @Test
    void aWeaponFromAnItemRunsOut() {
        shooter.weapon = Weapon.JET;
        shooter.weaponTicks = 2;
        fight.step(players);
        assertSame(Weapon.JET, shooter.weapon);
        fight.step(players);
        assertSame(Weapon.DROP, shooter.weapon);
    }

    @Test
    void aHotStoveBoilsAKettleOverButNobodyScores() {
        target.x = Kitchen.HOBS[0] + 50;
        target.heat = Fight.HEAT_TO_BOIL_OVER - 1;
        target.knockedOutBy = shooter.id;
        for (int i = 0; i < Difficulty.LEVEL_1.stoveOffTicks + Stove.WARNING_TICKS - 1; i++) fight.step(players);
        assertFalse(target.isKnockedOut());   // the warning does no harm
        fight.step(players);
        assertTrue(target.isKnockedOut());
        assertEquals(0, target.knockedOutBy);
        assertEquals(0, shooter.score);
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
        shooter.score = GameLength.POINTS_10.points - 1;
        target.heat = Fight.HEAT_TO_BOIL_OVER - 1;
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
