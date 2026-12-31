package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class SpacingTest {
    private static final double ALMOST = 0.01;

    private final Player first = new Player(1);
    private final Player second = new Player(2);

    private void play(int ticks, int buttonsOfFirst, int buttonsOfSecond) {
        for (int i = 0; i < ticks; i++) {
            Movement.step(first, buttonsOfFirst);
            Movement.step(second, buttonsOfSecond);
            Spacing.slideApart(List.of(first, second));
        }
    }

    @Test
    void twoKettlesAtOnePlaceEndSideBySide() {
        first.x = 300;
        second.x = 300;
        play(10, 0, 0);
        assertEquals(300 - Player.WIDTH / 2, first.x, ALMOST);
        assertEquals(300 + Player.WIDTH / 2, second.x, ALMOST);
    }

    @Test
    void youPushAStandingKettleAtHalfSpeed() {
        first.x = 1800;
        first.vx = Movement.SPEED;
        second.x = 1800 + Player.WIDTH;
        play(30, Movement.RIGHT, 0);
        assertEquals(1800 + Movement.SPEED / 4, first.x, 2);   // half of the way in half a second
        assertEquals(first.x + Player.WIDTH, second.x, ALMOST);
    }

    @Test
    void twoKettlesThatFlyAtEachOtherStop() {
        first.x = 1800;
        second.x = 1900;
        play(120, Movement.RIGHT, Movement.LEFT);
        assertEquals(1850 - Player.WIDTH / 2, first.x, 3);
        assertEquals(1850 + Player.WIDTH / 2, second.x, 3);
    }

    @Test
    void aKettleAtTheWallCannotBePushed() {
        first.x = 0;
        second.x = 100;
        play(60, 0, Movement.LEFT);
        assertEquals(0, first.x);
        assertEquals(Player.WIDTH, second.x, 3);
    }

    @Test
    void nobodyGetsThroughARowOfKettlesAtTheWall() {
        List<Player> row = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            Player player = new Player(i + 2);
            player.x = i * Player.WIDTH;
            row.add(player);
        }
        first.x = 500;
        List<Player> everyone = new ArrayList<>(row);
        everyone.add(first);
        for (int tick = 0; tick < 300; tick++) {
            Movement.step(first, Movement.LEFT);
            Spacing.slideApart(everyone);
        }
        for (Player player : row) assertTrue(first.x > player.x + Player.WIDTH / 2);
    }

    @Test
    void youCanFlyOverAnotherKettle() {
        first.x = 1800;
        first.y -= Spacing.SOLID_HEIGHT;
        second.x = 1820;
        double yBefore = first.y;
        Spacing.slideApart(List.of(first, second));
        assertEquals(1800, first.x);
        assertEquals(1820, second.x);
        assertEquals(yBefore, first.y);
    }

    @Test
    void theBrowserPushesInTheSameWay() throws IOException {
        String browserCode = Files.readString(Path.of("client/spacing.js"));
        assertTrue(browserCode.contains("const PASSES = " + Spacing.PASSES + ";"));
        assertTrue(browserCode.contains("const PUSH = " + Spacing.PUSH + ";"));
        assertTrue(browserCode.contains("const SOLID_HEIGHT = " + (int) Spacing.SOLID_HEIGHT + ";"));
    }
}
