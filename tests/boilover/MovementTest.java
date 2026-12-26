package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;

/**
 * Plays the button presses from shared/movement-cases.csv and compares every result with JavaScript.
 * The values must be exactly equal, because the browser predicts with one and the server decides with the other.
 */
class MovementTest {
    @Test
    void matchesJavaScriptExactly() throws Exception {
        List<String> lines = Files.readAllLines(Path.of("shared/movement-cases.csv"));
        Player player = null;
        for (String line : lines.subList(1, lines.size())) {   // the first line has the column names
            String[] column = line.split(",");
            if (column[1].equals("1")) {   // step 1 starts a new round
                player = new Player(1);
                player.x = Double.parseDouble(column[11]);
                player.kitchenWidth = Double.parseDouble(column[14]);
                player.waterUse = Double.parseDouble(column[15]);
            }
            int buttons = Integer.parseInt(column[2]);
            if (Boolean.parseBoolean(column[12])) Movement.stepInBubble(player, buttons);
            else Movement.step(player, buttons);

            String place = "round " + column[0] + ", step " + column[1] + ", buttons " + column[2] + ": ";
            assertEquals(Double.parseDouble(column[3]), player.x, place + "x");
            assertEquals(Double.parseDouble(column[4]), player.y, place + "y");
            assertEquals(Double.parseDouble(column[5]), player.vx, place + "vx");
            assertEquals(Double.parseDouble(column[6]), player.vy, place + "vy");
            assertEquals(Double.parseDouble(column[7]), player.water, place + "water");
            assertEquals(Boolean.parseBoolean(column[8]), player.onGround, place + "onGround");
            assertEquals(Integer.parseInt(column[9]), player.facing, place + "facing");
            assertEquals(Integer.parseInt(column[10]), player.reload, place + "reload");
            assertEquals(Integer.parseInt(column[13]), player.microwaveWait, place + "microwaveWait");
        }
    }
}
