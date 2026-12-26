package boilover;

import java.util.List;
import java.util.Locale;
import java.util.stream.Stream;
import tools.jackson.databind.json.JsonMapper;

/** The messages that browsers receive. Jackson turns each record into JSON with the same names. */
final class Messages {
    private static final JsonMapper JSON = JsonMapper.builder().build();   // safe to share between threads

    private record Welcome(String type, int id, String key) {
    }

    private record Refused(String type, String reason) {
    }

    /** winnerId is 0 while a round is being played. pointsToWin is 0 if the round ends after some minutes. */
    private record World(
        String type, long tick, int winnerId, int secondsToNextRound, int secondsLeft, int pointsToWin, double kitchenWidth,
        int level, double waterUse,
        List<PlayerView> players, List<ShotView> shots, List<Item> items, String stove, List<Integer> brokenJars
    ) {
    }

    private record PlayerView(
        int id, String name, boolean bot,
        double x, double y, double vx, double vy, double water, boolean onGround, int facing, int reload, int microwaveWait,
        int buttons, long inputsUsed,
        int heat, int score, boolean knockedOut, int knockedOutBy, boolean safe, Weapon weapon, int weaponTicks, int weaponShots, List<StoredWeapon> stored, int lid, int frozen, int flipped, int bubble, int blind, int ping
    ) {
        static PlayerView of(Player p) {
            return new PlayerView(
                p.id, p.name, p.isBot,
                p.x, p.y, p.vx, p.vy, p.water, p.onGround, p.facing, p.reload, p.microwaveWait,
                p.buttons, p.inputs.used(),
                p.heat, p.score, p.isKnockedOut(), p.knockedOutBy, p.isSafe(), p.weapon, p.weaponTicks, p.weaponShots, p.storedWeapons(), p.lidBlocks, p.frozenTicks, p.flippedTicks, p.bubbleTicks, p.blindTicks, p.pingMillis);
        }
    }

    /** hitId is 0 until it hits a kettle. This is then the last message about the shot. */
    private record ShotView(
        long id, int ownerId, Weapon weapon, int direction, double x, double y, long press, int part,
        int hitId, double targetMovedX, double targetMovedY, boolean armed, boolean misfired
    ) {
        static ShotView of(Shot shot) {
            return new ShotView(shot.id, shot.owner.id, shot.weapon, shot.direction, shot.x, shot.y, shot.press, shot.part,
                shot.hitId(), shot.targetMovedX(), shot.targetMovedY(), shot.isArmed(), shot.hasMisfired());
        }
    }

    private Messages() {}

    /** The key is a secret, so it is only ever sent to its own browser. */
    static String welcome(int id, String key) {
        return JSON.writeValueAsString(new Welcome("welcome", id, key));
    }

    /** client/net.js knows two reasons: "full" and "not-found". */
    static String refused(String reason) {
        return JSON.writeValueAsString(new Refused("refused", reason));
    }

    static String world(long tick, List<Player> players, Fight fight) {
        int winnerId = fight.winner() == null ? 0 : fight.winner().id;
        List<PlayerView> playerViews = players.stream().map(PlayerView::of).toList();
        List<ShotView> shotViews = Stream.concat(fight.shots().stream(), fight.endedShots().stream()).map(ShotView::of).toList();
        String stove = fight.stoveState().name().toLowerCase(Locale.ROOT);
        return JSON.writeValueAsString(new World(
            "world", tick, winnerId, fight.secondsToNextRound(), fight.secondsLeft(), fight.pointsToWin(), fight.kitchenWidth(),
            fight.difficulty().level(), fight.difficulty().waterUse,
            playerViews, shotViews, fight.items(), stove, fight.brokenJars()));
    }
}
