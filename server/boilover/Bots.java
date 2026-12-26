package boilover;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/** The bots of one room. They fill the empty places, and leave when more people join. */
final class Bots {
    /** People and bots together. Four fill the kitchen without making it crowded. */
    static final int PLAYERS_WITH_BOTS = 4;

    /** People have ids from 1. Starting high keeps the two groups apart, and gives bots their own colours. */
    private static final int FIRST_BOT_ID = 100;

    private final boolean isOn;
    private final List<Bot> bots = new ArrayList<>();
    private final Random random = new Random();

    Bots(boolean isOn) {
        this.isOn = isOn;
    }

    /** Lets every bot choose its buttons, and returns their players. */
    List<Player> play(List<Player> people) {
        int wanted = isOn ? Math.max(0, PLAYERS_WITH_BOTS - people.size()) : 0;
        while (bots.size() > wanted) bots.removeLast();
        while (bots.size() < wanted) addBot();

        List<Player> botPlayers = new ArrayList<>();
        for (Bot bot : bots) botPlayers.add(bot.player);
        List<Player> everyone = new ArrayList<>(people);
        everyone.addAll(botPlayers);
        for (Bot bot : bots) bot.player.buttons = bot.chooseButtons(everyone);
        return botPlayers;
    }

    private void addBot() {
        Player player = new Player(FIRST_BOT_ID + bots.size(), true);
        player.x = 900 + 500 * bots.size();   // apart from each other and from the person at 400
        bots.add(new Bot(player, random));
    }
}
