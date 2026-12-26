package boilover;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The limits from config/application.properties.
 *
 * @param maxRooms           how many rooms can exist at once
 * @param maxRoomsPerAddress how many of them one home or company can create
 * @param emptyRoomTimeout   how long a room waits for its first player, or for someone to come back
 * @param maxPlayers         how many can play in one room
 * @param messagesPerSecond  how fast one browser may send for a long time. A normal browser sends 60.
 * @param messageBurst       how many it may send at once, for example when a slow connection catches up
 * @param idleTimeout        how long a silent browser keeps its place
 */
@ConfigurationProperties("boilover")
public record Limits(
    int maxRooms,
    int maxRoomsPerAddress,
    Duration emptyRoomTimeout,
    int maxPlayers,
    int messagesPerSecond,
    int messageBurst,
    Duration idleTimeout
) {
}
