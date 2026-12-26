package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.zip.InflaterInputStream;
import org.junit.jupiter.api.Test;

class OutgoingMessageTest {
    @Test
    void aLongMessageGetsSmallerAndCanBeReadAgain() throws Exception {
        String text = "{\"name\":\"Zoë\",\"x\":100.5},".repeat(50);
        OutgoingMessage message = new OutgoingMessage(text);
        assertTrue(message.isWorthCompressing());
        assertTrue(message.compressed().length < text.length() / 3);
        byte[] back = new InflaterInputStream(new ByteArrayInputStream(message.compressed())).readAllBytes();
        assertEquals(text, new String(back, StandardCharsets.UTF_8));
        assertSame(message.compressed(), message.compressed());   // the work is done only once
    }

    @Test
    void aShortMessageStaysAsItIs() {
        assertFalse(new OutgoingMessage("{}").isWorthCompressing());
    }
}
