package boilover;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** The buttons on the start screen call this. Joining a room happens in PlaySocket. */
@RestController
class RoomController {
    /** Spring turns this into JSON, for example {"code":"K7RMW2QX"}. */
    record NewRoom(String code) {
    }

    private final Rooms rooms;

    RoomController(Rooms rooms) {
        this.rooms = rooms;
    }

    @PostMapping("/api/rooms")
    @ResponseStatus(HttpStatus.CREATED)
    NewRoom create(
        @RequestParam(defaultValue = "NONE") BotLevel bots,
        @RequestParam(defaultValue = "MINUTES_3") GameLength length,
        HttpServletRequest request
    ) {
        return rooms.create(bots, length, ClientAddress.of(request))
            .map(room -> new NewRoom(room.code))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Too many rooms"));
    }
}
