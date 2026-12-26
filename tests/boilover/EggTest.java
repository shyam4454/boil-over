package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Random;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class EggTest {
    private final Fight fight = new Fight(new Random(7), GameLength.MINUTES_3);
    private final Player thrower = new Player(1);
    private final Player target = new Player(2);
    private final List<Player> players = List.of(thrower, target);

    @BeforeEach
    void standNextToEachOther() {
        fight.step(players);
        thrower.x = 1400;
        target.x = 1500;
        for (int i = 0; i < Player.PLACES_REMEMBERED + Fight.SAFE_TICKS; i++) fight.step(players);
    }

    private void shoot(Player player) {
        player.shotFired = true;
        fight.step(players);
        player.shotFired = false;
    }

    private void throwEgg() {
        thrower.weapon = Weapon.EGG;
        thrower.weaponTicks = 100;
        thrower.weaponShots = 2;
        shoot(thrower);
        for (int i = 0; i < 30 && target.blindTicks == 0; i++) fight.step(players);
    }

    @Test
    void itCoversTheEyesForAWhile() {
        throwEgg();
        assertEquals(Fight.BLIND_TICKS, target.blindTicks);
        assertEquals(1, target.heat);
        for (int i = 0; i < Fight.BLIND_TICKS; i++) fight.step(players);
        assertEquals(0, target.blindTicks);
    }

    @Test
    void aKettleThatCannotSeeMisfires() {
        throwEgg();
        shoot(target);
        Shot shot = fight.shots().getLast();
        assertTrue(shot.hasMisfired());
        double startY = shot.y;
        for (int i = 0; i < 10; i++) shot.move();
        assertTrue(Math.abs(shot.y - startY) > 25, "it flew straight");
    }

    @Test
    void aKettleThatCanSeeShootsStraight() {
        shoot(target);
        assertFalse(fight.shots().getLast().hasMisfired());
    }
}
