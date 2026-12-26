package boilover;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

/** Connects the address /play to PlaySocket. */
@Configuration
@EnableWebSocket
class WebSocketConfig implements WebSocketConfigurer {
    private final PlaySocket playSocket;

    WebSocketConfig(PlaySocket playSocket) {
        this.playSocket = playSocket;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        // Spring accepts only pages from our own address. Another website cannot connect its visitors to our game.
        registry.addHandler(playSocket, "/play");
    }
}
