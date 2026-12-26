package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Random;
import org.junit.jupiter.api.Test;

class WeaponBagTest {
    private final Fight fight = new Fight(new Random(7), GameLength.MINUTES_3);
    private final Player player = new Player(1);

    private List<Weapon> stored() {
        return player.storedWeapons().stream().map(StoredWeapon::weapon).toList();
    }

    private void press(int buttons) {
        player.buttons = buttons;
        fight.step(List.of(player));
    }

    @Test
    void theSwitchButtonGoesRoundThroughAllWeapons() {
        press(0);
        player.takeWeapon(Weapon.TOAST, 480, 0);
        player.takeWeapon(Weapon.TRIPLE, 480, 0);
        player.takeWeapon(Weapon.EGG, 480, 2);
        for (Weapon next : List.of(Weapon.DROP, Weapon.TRIPLE, Weapon.TOAST, Weapon.EGG)) {
            press(Fight.SWITCH);
            press(Fight.SWITCH);   // holding it changes nothing
            assertEquals(next, player.weapon);
            press(0);
        }
        assertEquals(2, player.weaponShots);
    }

    @Test
    void aFourthWeaponReplacesTheOneInHand() {
        player.takeWeapon(Weapon.TOAST, 480, 0);
        player.takeWeapon(Weapon.TRIPLE, 480, 0);
        player.takeWeapon(Weapon.EGG, 480, 2);
        player.takeWeapon(Weapon.JET, 480, 0);
        assertEquals(Weapon.JET, player.weapon);
        assertEquals(List.of(Weapon.TOAST, Weapon.TRIPLE), stored());
    }

    @Test
    void withTheNormalShotInHandAFourthWeaponReplacesTheOldest() {
        player.takeWeapon(Weapon.TOAST, 480, 0);
        player.takeWeapon(Weapon.TRIPLE, 480, 0);
        player.takeWeapon(Weapon.EGG, 480, 2);
        player.switchWeapon();
        assertEquals(Weapon.DROP, player.weapon);
        player.takeWeapon(Weapon.JET, 480, 0);
        assertEquals(List.of(Weapon.TRIPLE, Weapon.EGG), stored());
    }

    @Test
    void theSameWeaponAgainOnlyGetsItsTimeBack() {
        player.takeWeapon(Weapon.TOAST, 100, 0);
        player.takeWeapon(Weapon.JET, 100, 0);
        player.takeWeapon(Weapon.TOAST, 480, 0);
        assertEquals(Weapon.TOAST, player.weapon);
        assertEquals(480, player.weaponTicks);
        assertEquals(List.of(Weapon.JET), stored());
    }

    @Test
    void timeRunsOnlyForTheWeaponInHand() {
        press(0);
        player.takeWeapon(Weapon.TOAST, 480, 0);
        player.takeWeapon(Weapon.JET, 100, 0);
        for (int i = 0; i < 100; i++) press(0);
        assertEquals(Weapon.DROP, player.weapon);   // the jet is used up
        assertEquals(List.of(new StoredWeapon(Weapon.TOAST, 480, 0)), player.storedWeapons());
    }

    @Test
    void aBotTakesOutTheWeaponsThatItCarries() {
        Player botPlayer = new Player(100, true, "Bot");
        Bot bot = new Bot(botPlayer, BotLevel.NORMAL, new Random(7));
        botPlayer.takeWeapon(Weapon.TOAST, 480, 0);
        botPlayer.takeWeapon(Weapon.JET, 480, 0);
        botPlayer.useNormalShot();
        int buttons = 0;
        for (int i = 0; i < 60; i++) buttons |= bot.chooseButtons(List.of(botPlayer), Stove.State.OFF);
        assertTrue((buttons & Fight.SWITCH) != 0);
    }

    @Test
    void onePressDoesAtMostTwoHitsToOneKettle() {
        PressDamage damage = new PressDamage();
        Player other = new Player(2);
        assertEquals(2, damage.limit(player, 2));
        assertEquals(2, damage.limit(player, 2));
        assertEquals(0, damage.limit(player, 2));
        assertEquals(2, damage.limit(other, 2));
    }
}
