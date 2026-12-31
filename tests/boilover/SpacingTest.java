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
    private final Player first = new Player(1);
    private final Player second = new Player(2);

    private void slide(int ticks) {
        for (int i = 0; i < ticks; i++) Spacing.slideApart(List.of(first, second));
    }

    @Test
    void twoKettlesAtOnePlaceEndSideBySide() {
        first.x = 300;
        second.x = 300;
        slide(60);
        assertEquals(300 - Player.WIDTH / 2, first.x);
        assertEquals(300 + Player.WIDTH / 2, second.x);
    }

    @Test
    void aWallStopsOnlyTheKettleBesideIt() {
        first.x = 0;
        second.x = 10;
        slide(60);
        assertEquals(0, first.x);
        assertEquals(Player.WIDTH, second.x, 0.01);
    }

    @Test
    void aKettleThatKeepsFlyingGetsPast() {
        first.x = 200;
        second.x = 300;
        for (int i = 0; i < 60; i++) {
            Movement.step(first, Movement.RIGHT);
            slide(1);
        }
        assertTrue(first.x > second.x + Player.WIDTH);
    }

    @Test
    void aKettleInTheWaySlowsYouDown() {
        first.x = 200;
        first.vx = Movement.SPEED;
        second.x = 240;
        Movement.step(first, Movement.RIGHT);
        double withoutBump = first.x;
        slide(1);
        assertEquals(withoutBump - Spacing.SLIDE, first.x, 0.01);
        assertEquals(240 + Spacing.SLIDE, second.x, 0.01);
    }

    @Test
    void aCrowdCannotHoldAKettleBack() {
        List<Player> everyone = new ArrayList<>(List.of(first));
        first.x = 1800;
        for (int id = 2; id <= 8; id++) {
            Player other = new Player(id);
            other.x = 1900;
            everyone.add(other);
        }
        for (int i = 0; i < 90; i++) {
            Movement.step(first, Movement.RIGHT);
            Spacing.slideApart(everyone);
        }
        for (Player other : everyone.subList(1, 8)) assertTrue(first.x > other.x);
    }

    @Test
    void kettlesAboveEachOtherStayWhereTheyAre() {
        first.x = 300;
        second.x = 300;
        second.y = first.y - Player.HEIGHT;
        slide(60);
        assertEquals(300, first.x);
        assertEquals(300, second.x);
    }

    @Test
    void theBrowserSlidesAtTheSameSpeed() throws IOException {
        String browserCode = Files.readString(Path.of("client/spacing.js"));
        assertTrue(browserCode.contains("const SLIDE = " + Spacing.SLIDE + ";"));
    }
}
