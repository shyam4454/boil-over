package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class PlayerNameTest {
    @Test
    void normalNamesStayTheSame() {
        assertEquals("Shyam 7", PlayerName.clean("Shyam 7", "Player 1"));
        assertEquals("Zoë", PlayerName.clean("  Zoë ", "Player 1"));
        assertEquals("ശ്യാം", PlayerName.clean("ശ്യാം", "Player 1"));
    }

    @Test
    void longNamesAreCut() {
        assertEquals("abcdefghijkl", PlayerName.clean("abcdefghijklmnop", "Player 1"));
    }

    @Test
    void signsThatCouldDoHarmAreRemoved() {
        assertEquals("bxb", PlayerName.clean("<b>x</b>\n\"\u202E", "Player 1"));
    }

    @Test
    void emptyNamesAreReplaced() {
        assertEquals("Player 1", PlayerName.clean(null, "Player 1"));
        assertEquals("Player 1", PlayerName.clean("  ", "Player 1"));
        assertEquals("Player 1", PlayerName.clean("<>", "Player 1"));
    }
}
