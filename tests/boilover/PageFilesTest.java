package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

/** Checks that the page fetches all of its code at once, so that the start screen is not late. */
class PageFilesTest {
    private static final Path CLIENT = Path.of("client");
    private static final Pattern PRELOADED = Pattern.compile("<link rel=\"modulepreload\" href=\"([^\"]+)\">");

    @Test
    void thePageFetchesEveryScriptAtOnce() throws IOException {
        String page = Files.readString(CLIENT.resolve("index.html"));
        List<String> preloaded = PRELOADED.matcher(page).results().map(match -> match.group(1)).sorted().toList();
        assertEquals(scriptsExceptTheFirst(), preloaded);
    }

    /** The page starts game.js itself, so it does not need a line of its own. */
    private static List<String> scriptsExceptTheFirst() throws IOException {
        try (var files = Files.list(CLIENT)) {
            return files.map(file -> file.getFileName().toString())
                .filter(name -> name.endsWith(".js") && !name.equals("game.js"))
                .sorted()
                .toList();
        }
    }
}
