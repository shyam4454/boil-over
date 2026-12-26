# Boil Over

A multiplayer browser game. Kettles with steam jetpacks fight in a kitchen. Create a game, send the link, and play on a phone, tablet or computer. Bots can fill the empty places.

**Play it now: https://boil-over.onrender.com** (the first start can take a minute, because the free server sleeps)

![Five kettles fight in the kitchen](docs/game.png)

Flying and shooting use the same water, so every attack leaves you less water to escape. Three hits make a kettle boil over. On the start screen you choose how a round ends: after 3, 6, 9 or 12 minutes, or when somebody has 10, 20 or 25 points. After a tie the next point wins, and the clock waits while you are alone. Then everyone can press Replay, or wait 15 seconds.

The kitchen has three areas. An old, vintage kitchen opens as a fourth one when a round starts with six or more people. Up to eight can play. The kitchen is wider than the screen, so arrows point to the kettles you cannot see. Keep off the hobs: they flash as a warning, and then they burn. Shoot the glass jars: about half of them have an item inside, and they come back after 25 seconds. Fly into the side of a microwave and you come out of the other one, once every 5 seconds. The windows follow the real time of day, and sometimes it rains.

| Item | What it does |
| --- | --- |
| Full tank | Fills your water |
| Ice | Removes all your hits |
| Triple shot | Three drops that spread out |
| Heavy shot | Slow and large, counts as two hits |
| Bouncy shot | Falls and bounces off shelves |
| Steam jet | Thin, very fast and long |
| Pea shooter | Three quick peas, each counts as half a hit |
| Grape bunch | Five grapes that spread out and fall, each counts as half a hit. Best from close by |
| Toast launcher | Pops out of the toaster. Two slices that fly over things and come down |
| Ice cube | Always in the fridge. Your next shot freezes a kettle for 2 seconds, so it cannot move or shoot |
| Soap | At the sinks. You throw one bar, and it lies there for 10 seconds. An opponent who touches it flips onto the lid and cannot do anything for a moment |
| Thumb tacks | On the picture shelf, every 20 seconds. The strongest weapon: each one counts as two hits, but you have them for only 4 seconds |
| Bubble gun | Two bubbles. They do no harm, but a kettle that is hit floats to the ceiling for 3 seconds and can only steer slowly. Any other shot then boils it over at once |
| Eggs | Two of them. Each is half a hit, and it covers the eyes for 4 seconds. Shots of that kettle then go a wrong way |
| Soda can | A mine. You have 20 seconds to throw it. After a second on the ground it blinks, and then it boils over every kettle that comes near, also yours. It waits for 30 seconds |
| Pot lid | Found on the pan rails. A shield. Sends four shots from the front back. It does not protect your back |

Any other weapon from an item lasts 8 seconds.

You can carry three special weapons. `Q`, or a tap on the weapon bar, goes to the next one, and the normal shot is always in the list. Time runs only for the weapon in your hand. A fourth weapon takes the place of the one in your hand. One press of the shoot button can never do more than two hits to the same kettle.

Each round is one level harder, the same for everybody, up to level 5: the stove gets hot more often, flying uses more water, and more of the water and ice items become soda cans. The bots think faster and shoot more, and later they also fetch items and dodge shots. A new room starts at level 1.

At level 1, a full tank is enough for 5 seconds of flying. The clock on the wall shows your real time.

When another player boils you over, you see the last moment on that player's screen. Every screen is a little behind the server, and this shows why a hit can look unfair. The server measures each delay with a question in its messages that the browser repeats. A WebSocket ping would be simpler, but the proxy at Render does not pass it on.

## Run it

You need Java 21 or newer, with `JAVA_HOME` set to its folder. The first start downloads Maven and Spring Boot, so it needs the internet and takes longer.

| | Mac or Linux | Windows |
| --- | --- | --- |
| Start the game on http://localhost:8080 | `sh run.sh` | `run.bat` |
| Run every test | `sh check.sh` | `check.bat` |

| | Keyboard | Touch |
| --- | --- | --- |
| Fly | W, up arrow or Space | Left thumb: drag up |
| Move | A and D, or arrows | Left thumb: drag sideways |
| Drop through a shelf | S or down arrow | Left thumb: drag down |
| Shoot | F, J, Enter or a mouse click | Right thumb: press |
| Replay after a round | R | Press the button |

## How it works

```mermaid
flowchart LR
  subgraph Browser
    Keys[Keys and thumbs] --> Prediction[Prediction: your kettle moves at once]
    Snapshots[Snapshots: the others, 0.1 s late] --> Canvas
    Prediction --> Canvas
  end
  subgraph Server["Java server"]
    Socket[PlaySocket, one virtual thread for each browser] --> Queue[InputQueue]
    Queue --> Loop[GameLoop, one thread, 60 ticks a second]
    Loop --> Room[Room: movement, bots, fight]
    Room --> Outbox[Outbox of each browser]
  end
  Keys -- "button numbers, 60 a second" --> Socket
  Outbox -- "the world, 20 a second, compressed" --> Snapshots
  Outbox -- "corrections" --> Prediction
```

- **The server decides everything.** Browsers send only button numbers, so a changed browser cannot move itself or refill its water.
- **The game loop** moves every room 60 times a second and sends positions 20 times a second.
- **Your own kettle moves at once.** The browser predicts it, then replays your newest presses on top of the server's answer.
- **Other kettles are drawn 0.1 seconds in the past,** gliding between known positions.
- **You hit what you see.** The server remembers where every kettle was for the last quarter of a second. It checks your shot against the moment that your screen was showing. Games call this lag compensation. The price: somebody who has just moved away can still be hit, so the server never looks back more than a quarter of a second.
- **The rules exist in Java and JavaScript,** and a test compares 15,000 steps for exactly equal results.

## What is in here

| File | What it does |
| --- | --- |
| `client/game.js` | Controls and the browser's loop |
| `client/movement.js` | The movement rules in JavaScript |
| `client/net.js` | Messages, and connecting again after a problem |
| `client/prediction.js`, `client/snapshots.js` | Hide internet delay |
| `client/kettle.js`, `client/effects.js`, `client/arrows.js` | Draw the kettles, the shots and steam, and the arrows |
| `client/score-card.js` | Fills the score list during play and after a round |
| `client/blasts.js` | Draws the explosion when a kettle boils over |
| `client/own-shots.js`, `client/weapons.js` | Fly your own shots at once, before the server answers |
| `client/tap-water.js` | Draws the water while a kettle fills up |
| `client/death-replay.js` | Shows the last moment before you boiled over, as the shooter saw it |
| `client/items.js`, `client/stove.js`, `client/clock.js` | Draw the items, the hot hobs and the real time on the clock |
| `client/weapon-bag.js`, `client/weapon-bar.js` | The weapons that you carry: the rule and the bar |
| `client/soda.js`, `client/egg.js`, `client/lid.js`, `client/ice.js` | Draw these items, and what they do to a kettle |
| `client/old-kitchen.js` | Draws the fourth area |
| `client/areas.js`, `client/shelves.js` | The four areas, and the colour of the shelves in each |
| `client/jars.js`, `client/microwave.js` | Draw the jars that are whole, and the light in the microwaves |
| `client/windows.js`, `client/lamps.js` | Draw the sky and rain, and the swinging lamps |
| `client/notice.js` | The message at the start of a harder round |
| `client/spacing.js` | Slides your kettle away from others that it overlaps. The same as `Spacing.java` |
| `client/time-travel.js` | Draws the trip through the microwaves |
| `client/lid-blocks.js` | The picture when a lid sends a shot back |
| `client/kitchen.js`, `client/decorations.js`, `client/draw.js` | Draw the background once |
| `client/menu.js`, `client/name.js`, `client/demo.js` | Start screen, your name, and the small fight behind it |
| `client/scene.js`, `client/results.js` | Scores and the Replay panel |
| `client/audio.js`, `client/sound.js`, `client/music.js` | The synthesizer, the sounds of the fight, and the kitchen music |
| `server/boilover/PlaySocket.java` | The network side: joining, limits and sending |
| `server/boilover/Rooms.java`, `Room.java` | All rooms, and one room with its players |
| `server/boilover/GameLoop.java`, `TickTimer.java` | Runs the ticks and measures them |
| `server/boilover/SecurityHeaders.java` | Tells browsers what the page may never do |
| `server/boilover/Movement.java`, `Fight.java`, `Bot.java` | The rules, the scores, and the bots |
| `server/boilover/Weapon.java`, `Shot.java`, `Items.java`, `Jars.java`, `Stove.java` | What can hit you or help you |
| `server/boilover/PlayerName.java` | Cleans the names that browsers send |
| `server/boilover/GameLength.java` | When a round ends |
| `server/boilover/Difficulty.java` | What gets harder at each level |
| `server/boilover/OutgoingMessage.java` | One message for a whole room, compressed only once |
| `server/boilover/InputQueue.java`, `Connection.java`, `MessageLimit.java`, `ClientAddress.java` | Safe hand-over between threads, and protection |
| `config/application.properties` | The port and every limit |
| `tests/boilover` | Automated tests |

## The messages

Browser to server, 60 times a second: the numbers of the held buttons, added together.

| Button | Left | Right | Fly | Down | Shoot | Replay | Next weapon |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Number | 1 | 2 | 4 | 8 | 16 | 32 | 128 |

So flying right is `6`. The browser also adds `64` while the question of the server is 1. This is how the server measures the delay. The room and your name are in the address, for example `/play?room=K7RMW2QX&name=Whistler`. The server answers once with `{"type":"welcome","id":2,"key":"..."}`, and then 20 times a second with a `world` message: the tick, the winner of the round, the seconds until the next round, the seconds left or the points that win, all players, shots and items, the state of the stove, and the numbers of the broken jars. For each player, `inputsUsed` says how many of its messages the server has used. Each shot says which `press` fired it, so the browser can match it with the copy that it already drew. The last message about a shot that hits says who was hit (`hitId`), so that every screen draws it up to the kettle.

A page that adds `&compress=yes` to the address gets the long messages compressed, which makes them about three times smaller. WebSockets can do this by themselves, but the network of Render removes that option.

If you cannot join, the only message is `{"type":"refused","reason":"full"}`, or the reason `not-found`. The browser connects again by itself after 5 seconds without any message. It then adds `&key=...` from its welcome message to the address, and for two minutes the server gives it the same number, name and score back. The key is a secret, so other players never receive it. A hidden page waits until somebody looks at it again.

A player who sends nothing for half a second lets go of every button, and loses the place after 10 to 20 seconds. An empty room waits 10 minutes for somebody to come back.

## Test tools

- **Slow internet:** add `delay=200` to the page address, for example http://localhost:8080/?delay=200. It adds 200 milliseconds to every round trip.
- **Many rooms:** `tools/load-test.mjs` explains how to measure the server.
- **After changing `client/movement.js`:** change `Movement.java` in the same way, then run `node tools/make-cases.mjs` and the tests.

Measured on a 12-thread laptop that also ran the test program:

| Rooms | Kettles | Average tick | Slowest 1% of ticks |
| --- | --- | --- | --- |
| 100 | 500 | 3.2 to 3.4 ms | over 7 to 16 ms |
| 200 | 1,000 | 8 to 9 ms | over 20 to 46 ms, which is too slow |
| 400 | 2,000 | 12 to 13 ms | over 26 to 47 ms, which is too slow |

A tick must finish in 16.7 ms. The server allows 50 rooms by default, and 10 for one internet address. If the average tick takes more than 8 ms, it takes no new rooms until it is faster again, so that the running games stay smooth.

[docs/audit.md](docs/audit.md) lists what was checked before release, and what is still open.

## Put it online

The `Dockerfile` builds one image for any host that runs containers and supports WebSockets. The host's HTTPS address works without changes, because the page then uses `wss`. Rooms are kept in memory, so use one server, and expect a restart to end the games that are running.
