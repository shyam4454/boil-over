package boilover;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** The browser flies its own shots before the server answers, so both must know the same values. */
class WeaponTest {
    @Test
    void theBrowserKnowsTheSameWeapons() throws Exception {
        String file = Files.readString(Path.of("client/weapons.js"));
        String json = file.substring(file.indexOf('{', file.indexOf("WEAPONS")), file.lastIndexOf('}') + 1);
        JsonNode weapons = JsonMapper.builder().build().readTree(json);

        // The order matters too, because the switch button goes through the weapons in this order
        assertEquals(Arrays.stream(Weapon.values()).map(Weapon::name).toList(), List.copyOf(weapons.propertyNames()));
        for (Weapon weapon : Weapon.values()) {
            JsonNode inBrowser = weapons.get(weapon.name());
            assertEquals(weapon.speed, inBrowser.get("speed").asDouble(), weapon.name());
            assertEquals(weapon.radius, inBrowser.get("radius").asDouble(), weapon.name());
            assertEquals(weapon.lifeTicks, inBrowser.get("lifeTicks").asInt(), weapon.name());
            assertEquals(weapon.gravity, inBrowser.get("gravity").asDouble(), weapon.name());
            assertEquals(weapon.landing.name(), inBrowser.get("landing").asString(), weapon.name());
            assertEquals(weapon.burst, inBrowser.get("burst").asInt(), weapon.name());
            double[] startSpeeds = inBrowser.get("startSpeedsY").valueStream().mapToDouble(JsonNode::asDouble).toArray();
            assertArrayEquals(weapon.startSpeedsY, startSpeeds, weapon.name());
        }
    }
}
