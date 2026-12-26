package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Random;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class SodaCanTest {
    private final Fight fight = new Fight(new Random(7), GameLength.MINUTES_3);
    private final Player owner = new Player(1);
    private final Player other = new Player(2);
    private final List<Player> players = List.of(owner, other);

    @BeforeEach
    void ownerThrowsACan() {
        fight.step(players);
        owner.safeTicks = 0;
        other.safeTicks = 0;
        owner.x = 1330;
        other.x = 3000;
        other.y = 100;
        owner.weapon = Weapon.SODA;
        owner.weaponTicks = 100;
        owner.weaponShots = 1;
        owner.shotFired = true;
        fight.step(players);
        owner.shotFired = false;
    }

    private void waitUntilArmed() {
        for (int i = 0; i < 120; i++) fight.step(players);
        assertTrue(fight.shots().getFirst().isArmed());
    }

    private void goToCan(Player player) {
        Shot can = fight.shots().getFirst();
        player.x = can.x - Player.WIDTH / 2;
        player.y = can.y - Player.HEIGHT / 2;
    }

    @Test
    void itWaitsForAMomentBeforeItIsArmed() {
        for (int i = 0; i < 40; i++) fight.step(players);
        goToCan(other);
        fight.step(players);
        assertFalse(other.isKnockedOut());
        assertEquals(Weapon.DROP, owner.weapon);   // there was only one can
    }

    @Test
    void itBoilsOverAKettleThatComesNear() {
        waitUntilArmed();
        assertFalse(owner.isKnockedOut());   // the throw is far enough
        goToCan(other);
        fight.step(players);
        assertTrue(other.isKnockedOut());
        assertEquals(1, owner.score);
        assertTrue(fight.shots().isEmpty());
        assertEquals(other.id, fight.endedShots().getLast().hitId());
    }

    @Test
    void itAlsoHurtsItsOwnerButGivesNoPoint() {
        waitUntilArmed();
        goToCan(owner);
        fight.step(players);
        assertTrue(owner.isKnockedOut());
        assertEquals(owner.id, owner.knockedOutBy);
        assertEquals(0, owner.score);
    }

    @Test
    void itReachesEverybodyAroundIt() {
        waitUntilArmed();
        goToCan(other);
        goToCan(owner);
        owner.x += 110;   // too far to set it off, but not far enough away
        fight.step(players);
        assertTrue(other.isKnockedOut());
        assertTrue(owner.isKnockedOut());
        assertEquals(1, owner.score);
    }

    @Test
    void itDisappearsWhenItsOwnerLeaves() {
        waitUntilArmed();
        goToCan(other);
        fight.step(List.of(other));
        assertFalse(other.isKnockedOut());
        assertTrue(fight.shots().isEmpty());
    }

    @Test
    void itStopsAtAWall() {
        Shot can = new Shot(9, owner, Weapon.SODA, -260);
        can.x = 1190;   // the fridge starts at 1200
        for (int i = 0; i < 100; i++) can.move();
        assertTrue(can.x < 1200);
        assertTrue(can.isArmed());
        assertFalse(can.isFinished());
    }
}
