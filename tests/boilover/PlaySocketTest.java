package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.WebSocket;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.test.annotation.DirtiesContext;

/** Starts the real server on a free port and connects to it as a browser would. */
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {"boilover.max-players=2", "boilover.max-rooms=2",
        "boilover.message-burst=100", "boilover.idle-timeout=2s"})
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)   // each test gets an empty game
class PlaySocketTest {
    @Value("${local.server.port}")
    private int port;

    private final HttpClient http = HttpClient.newHttpClient();
    private String room;

    @BeforeEach
    void createRoom() throws Exception {
        HttpResponse<String> response = postRoom();
        assertEquals(201, response.statusCode());
        room = response.body().split("\"")[3];   // {"code":"K7RMW2QX"}
    }

    @Test
    void playersInDifferentRoomsDoNotSeeEachOther() throws Exception {
        Browser first = connect();
        first.nextMessage();
        createRoom();
        Browser second = connect();
        second.nextMessage();
        assertFalse(second.nextMessage().contains("},{"));   // only one player in the list
        first.messages.clear();
        assertFalse(first.nextMessage().contains("},{"));
    }

    @Test
    void everyAnswerHasTheSecurityHeaders() throws Exception {
        HttpRequest page = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/")).build();
        HttpResponse<Void> response = http.send(page, HttpResponse.BodyHandlers.discarding());
        assertEquals(200, response.statusCode());
        assertTrue(response.headers().firstValue("Content-Security-Policy").orElse("").contains("default-src 'self'"));
        assertEquals("nosniff", response.headers().firstValue("X-Content-Type-Options").orElse(""));
    }

    @Test
    void anUnknownRoomIsRefused() throws Exception {
        room = "NOSUCHROOM";
        Browser browser = connect();
        assertEquals("{\"type\":\"refused\",\"reason\":\"not-found\"}", browser.nextMessage());
        assertEquals(4004, browser.closeCode());
    }

    @Test
    void thereIsALimitOnRooms() throws Exception {
        createRoom();
        assertEquals(503, postRoom().statusCode());
    }

    @Test
    void ourOwnPageCanConnectThroughAnHttpsHost() throws Exception {
        Browser browser = new Browser();
        browser.socket = http.newWebSocketBuilder()
            .header("Origin", "https://play.example.com")
            .header("X-Forwarded-Host", "play.example.com")
            .header("X-Forwarded-Proto", "https")
            .buildAsync(address(), browser)
            .join();
        assertTrue(browser.nextMessage().contains("welcome"));
    }

    @Test
    void welcomeComesBeforeTheWorld() throws Exception {
        Browser browser = connect();
        assertTrue(browser.nextMessage().contains("\"type\":\"welcome\""));
        assertTrue(browser.nextMessage().contains("\"type\":\"world\""));
    }

    @Test
    void playersKeepTheNameThatTheyChose() throws Exception {
        room += "&name=Zo%C3%AB%20%3Cb%3E";
        Browser browser = connect();
        browser.nextMessage();
        assertTrue(browser.nextMessage().contains("\"name\":\"Zoë b\""));
    }

    @Test
    void anExtraPlayerIsToldThatTheRoomIsFull() throws Exception {
        connect().nextMessage();
        connect().nextMessage();
        Browser browser = connect();
        assertEquals("{\"type\":\"refused\",\"reason\":\"full\"}", browser.nextMessage());
        assertEquals(4003, browser.closeCode());
    }

    @Test
    void aBrowserThatSendsTooFastIsClosed() throws Exception {
        Browser browser = connect();
        browser.nextMessage();
        try {
            for (int i = 0; i < 1000; i++) browser.socket.sendText("2", true).join();
        } catch (CompletionException e) {
            // The server closed the connection while we were still sending
        }
        assertEquals(1008, browser.closeCode());
    }

    @Test
    void aMessageThatIsTooLongIsClosed() throws Exception {
        Browser browser = connect();
        browser.nextMessage();
        browser.socket.sendText("2".repeat(1000), true).join();
        assertEquals(1009, browser.closeCode());
    }

    @Test
    void aSilentBrowserLosesItsPlace() throws Exception {
        Browser browser = connect();
        browser.nextMessage();
        assertNotNull(browser.closed.get(20, TimeUnit.SECONDS));
    }

    @Test
    void anotherWebsiteCannotConnect() {
        assertThrows(CompletionException.class, () -> http.newWebSocketBuilder()
            .header("Origin", "https://example.com")
            .buildAsync(address(), new Browser())
            .join());
    }

    private URI address() {
        return URI.create("ws://localhost:" + port + "/play?room=" + room);
    }

    private HttpResponse<String> postRoom() throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/rooms"))
            .POST(HttpRequest.BodyPublishers.noBody())
            .build();
        return http.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private Browser connect() {
        Browser browser = new Browser();
        browser.socket = http.newWebSocketBuilder().buildAsync(address(), browser).join();
        return browser;
    }

    private static final class Browser implements WebSocket.Listener {
        final BlockingQueue<String> messages = new LinkedBlockingQueue<>();
        final CompletableFuture<Integer> closed = new CompletableFuture<>();
        final StringBuilder unfinished = new StringBuilder();
        WebSocket socket;

        String nextMessage() throws InterruptedException {
            String message = messages.poll(5, TimeUnit.SECONDS);
            assertNotNull(message, "no message arrived");
            return message;
        }

        int closeCode() throws Exception {
            return closed.get(5, TimeUnit.SECONDS);
        }

        @Override
        public CompletionStage<?> onText(WebSocket socket, CharSequence text, boolean last) {
            unfinished.append(text);
            if (last) {
                messages.add(unfinished.toString());
                unfinished.setLength(0);
            }
            socket.request(1);
            return null;
        }

        @Override
        public CompletionStage<?> onClose(WebSocket socket, int code, String reason) {
            closed.complete(code);
            return null;
        }

        @Override
        public void onError(WebSocket socket, Throwable error) {
            closed.completeExceptionally(error);
        }
    }
}
