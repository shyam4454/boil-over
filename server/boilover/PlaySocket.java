package boilover;

import jakarta.websocket.Session;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.BinaryMessage;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.adapter.NativeWebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;
import org.springframework.web.util.UriUtils;

/**
 * The network side of the game. It turns Spring's WebSocket events into calls to a Room,
 * and closes connections that break the limits. It knows nothing about the rules of the game.
 */
@Component
class PlaySocket extends TextWebSocketHandler {
    /** Codes from 4000 are free for each app to use. */
    static final CloseStatus ROOM_NOT_FOUND = new CloseStatus(4004, "Room not found");
    static final CloseStatus ROOM_FULL = new CloseStatus(4003, "Room is full");
    static final CloseStatus TOO_FAST = CloseStatus.POLICY_VIOLATION.withReason("Too many messages");

    /** The longest correct message has 2 characters. */
    private static final int LONGEST_MESSAGE = 16;

    /** Tomcat's own setting. We always send, so only the time since the last message from the browser is useful. */
    private static final String READ_IDLE_TIMEOUT = "org.apache.tomcat.websocket.READ_IDLE_TIMEOUT_MS";

    private static final Logger log = LoggerFactory.getLogger(PlaySocket.class);

    private final Rooms rooms;
    private final Limits limits;
    private final Map<String, Client> clients = new ConcurrentHashMap<>();   // the key is the session id

    /** What we keep for each browser that is playing. */
    private record Client(Room room, Connection connection, MessageLimit messageLimit, Thread writer) {
    }

    PlaySocket(Rooms rooms, Limits limits) {
        this.rooms = rooms;
        this.limits = limits;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws IOException {
        Room room = rooms.find(addressValue(session, "room"));
        Connection connection = new Connection();
        Room.JoinResult result = room == null ? Room.JoinResult.CLOSED
            : room.join(connection, addressValue(session, "name"), addressValue(session, "key"), System.nanoTime());
        if (result != Room.JoinResult.JOINED) {
            refuse(session, result == Room.JoinResult.FULL);
            return;
        }
        session.setTextMessageSizeLimit(LONGEST_MESSAGE);
        setIdleTimeout(session);

        boolean canDecompress = addressValue(session, "compress").equals("yes");
        Thread writer = Thread.ofVirtual().unstarted(() -> sendMessages(session, connection, canDecompress));
        MessageLimit messageLimit =
            new MessageLimit(limits.messagesPerSecond(), limits.messageBurst(), System.nanoTime());
        clients.put(session.getId(), new Client(room, connection, messageLimit, writer));
        writer.start();
    }

    /** Sends the reason as a normal message too, because some hosts do not pass the close code to the browser. */
    private static void refuse(WebSocketSession session, boolean isFull) throws IOException {
        session.sendMessage(new TextMessage(Messages.refused(isFull ? "full" : "not-found")));
        session.close(isFull ? ROOM_FULL : ROOM_NOT_FOUND);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws IOException {
        Client client = clients.get(session.getId());
        if (client == null) return;   // it could not join, and this connection is closing
        if (!client.messageLimit().allow(System.nanoTime())) {
            log.warn("Closing a connection that sent too many messages");
            session.close(TOO_FAST);
            return;
        }
        client.room().receive(client.connection(), message.getPayload());
    }

    /** Spring always calls this at the end, also after an error. */
    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        Client client = clients.remove(session.getId());
        if (client == null) return;
        client.writer().interrupt();
        client.room().leave(client.connection(), System.nanoTime());
    }

    /** Runs on its own virtual thread for each browser, so a slow browser makes only itself wait. */
    private void sendMessages(WebSocketSession session, Connection connection, boolean canDecompress) {
        try {
            while (true) session.sendMessage(forBrowser(connection.takeMessage(), canDecompress));
        } catch (InterruptedException e) {
            // The browser has gone, and afterConnectionClosed stopped this thread
        } catch (IOException | IllegalStateException e) {
            log.debug("Could not send to a browser that has gone", e);
        }
    }

    /** Old browsers cannot decompress, so they get plain text. */
    private static WebSocketMessage<?> forBrowser(OutgoingMessage message, boolean canDecompress) {
        return canDecompress && message.isWorthCompressing()
            ? new BinaryMessage(message.compressed())
            : new TextMessage(message.text());
    }

    /** The address looks like /play?room=K7RMW2QX&name=Whistler&key=... Returns an empty text if the value is not there. */
    private static String addressValue(WebSocketSession session, String key) {
        String value = UriComponentsBuilder.fromUri(session.getUri()).build().getQueryParams().getFirst(key);
        return value == null ? "" : UriUtils.decode(value, StandardCharsets.UTF_8);
    }

    private void setIdleTimeout(WebSocketSession session) {
        Session tomcatSession = ((NativeWebSocketSession) session).getNativeSession(Session.class);
        if (tomcatSession == null) return;
        tomcatSession.getUserProperties().put(READ_IDLE_TIMEOUT, limits.idleTimeout().toMillis());
    }
}
