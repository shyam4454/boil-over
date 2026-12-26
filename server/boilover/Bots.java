package boilover;

import java.util.ArrayList;
import java.util.List;
import java.util.random.RandomGenerator;

/** The bots of one room. They fill the empty places, and leave when more people join. */
final class Bots {
    /** People and bots together. Five fill the kitchen without making it crowded. */
    static final int PLAYERS_WITH_BOTS = 5;

    /** People have ids from 1. Starting high keeps the two groups apart, and gives bots their own colours. */
    /**
     * The id also chooses one of six colours in client/kettle.js. People count up from 1 and bots count down
     * from here, so that a person and a bot do not get the same colour.
     */
    private static final int FIRST_BOT_ID = 102;

    private final BotLevel level;
    private final List<Bot> bots = new ArrayList<>();
    private final RandomGenerator random;

    Bots(BotLevel level, RandomGenerator random) {
        this.level = level;
        this.random = random;
    }

    /** Lets every bot choose its buttons, and returns their players. */
    List<Player> play(List<Player> people, Fight fight) {
        int wanted = level == BotLevel.NONE ? 0 : Math.max(0, PLAYERS_WITH_BOTS - people.size());
        while (bots.size() > wanted) bots.removeLast();
        while (bots.size() < wanted) addBot();

        List<Player> botPlayers = new ArrayList<>();
        for (Bot bot : bots) botPlayers.add(bot.player);
        List<Player> everyone = new ArrayList<>(people);
        everyone.addAll(botPlayers);
        for (Bot bot : bots) bot.player.buttons = bot.chooseButtons(everyone, fight, fight.difficulty().level());
        return botPlayers;
    }

    private void addBot() {
        Player player = new Player(FIRST_BOT_ID - bots.size(), true, "Bot " + (bots.size() + 1));
        bots.add(new Bot(player, level, random));
    }
}
