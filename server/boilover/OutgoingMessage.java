package boilover;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.zip.Deflater;
import java.util.zip.DeflaterOutputStream;

/**
 * One message for the browsers. Everybody in a room gets the same one, so it is compressed only once.
 *
 * WebSockets can compress by themselves, but our hosting company removes that option on the way.
 * The compressing is done by the first thread that sends the message, so the game loop never waits for it.
 */
final class OutgoingMessage {
    /** Shorter messages do not become much smaller. */
    private static final int SHORTEST_TO_COMPRESS = 300;

    private final String text;
    private byte[] compressed;   // null until somebody needs it

    OutgoingMessage(String text) {
        this.text = text;
    }

    String text() {
        return text;
    }

    boolean isWorthCompressing() {
        return text.length() >= SHORTEST_TO_COMPRESS;
    }

    /** The text in the zlib format. Browsers call it "deflate". */
    synchronized byte[] compressed() {
        if (compressed == null) compressed = compress(text);
        return compressed;
    }

    private static byte[] compress(String text) {
        Deflater deflater = new Deflater(Deflater.BEST_SPEED);   // the best size is only a little smaller
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (DeflaterOutputStream out = new DeflaterOutputStream(bytes, deflater)) {
            out.write(text.getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new UncheckedIOException(e);   // cannot happen, because nothing leaves the memory
        } finally {
            deflater.end();   // it uses memory that Java does not clean up quickly
        }
        return bytes.toByteArray();
    }
}
