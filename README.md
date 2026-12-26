# Boil Over

A multiplayer browser game. Kettles with steam jetpacks fight in a kitchen. Create a game, send the link, and play on a phone, tablet or computer. Bots can fill the empty places.

Flying and shooting use the same water, so every attack leaves you less water to escape. Three hits make a kettle boil over. The first to five points wins the round.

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

## How it works

- **The server decides everything.** Browsers send only button numbers, so a changed browser cannot move itself or refill its water.
- **The game loop** moves every room 60 times a second and sends positions 20 times a second.
- **Your own kettle moves at once.** The browser predicts it, then replays your newest presses on top of the server's answer.
- **Other kettles are drawn 0.1 seconds in the past,** gliding between known positions.
- **The rules exist in Java and JavaScript,** and a test compares 4,000 steps for exactly equal results.

## What is in here

| File | What it does |
| --- | --- |
| `client/game.js` | Controls, the browser's loop and drawing the kettles |
| `client/movement.js` | The movement rules in JavaScript |
| `client/net.js` | Messages, and connecting again after a problem |
| `client/prediction.js`, `client/snapshots.js` | Hide internet delay |
| `client/menu.js`, `client/scene.js`, `client/sound.js`, `client/kitchen.js` | Start screen, scores, sound and the kitchen |
| `server/boilover/PlaySocket.java` | The network side: joining, limits and sending |
| `server/boilover/Rooms.java`, `Room.java` | All rooms, and one room with its players |
| `server/boilover/GameLoop.java`, `TickTimer.java` | Runs the ticks and measures them |
| `server/boilover/Movement.java`, `Fight.java`, `Bot.java` | The rules, the shots and scores, and the bots |
| `server/boilover/InputQueue.java`, `Connection.java`, `MessageLimit.java` | Safe hand-over between threads, and protection |
| `config/application.properties` | The port and every limit |
| `tests/boilover` | Automated tests |

## The messages

Browser to server, 60 times a second: the numbers of the held buttons, added together.

| Button | Left | Right | Fly | Down | Shoot |
| --- | --- | --- | --- | --- | --- |
| Number | 1 | 2 | 4 | 8 | 16 |

So flying right is `6`. The server answers once with `{"type":"welcome","id":2}`, and then 20 times a second with a `world` message: the tick, the winner of the round, all players and all shots. For each player, `inputsUsed` says how many of its messages the server has used.

If you cannot join, the only message is `{"type":"refused","reason":"full"}`, or the reason `not-found`. The browser connects again by itself after 5 seconds without any message.

## Test tools

- **Slow internet:** add `delay=200` to the page address, for example http://localhost:8080/?delay=200. It adds 200 milliseconds to every round trip.
- **Many rooms:** `tools/load-test.mjs` explains how to measure the server.
- **After changing `client/movement.js`:** change `Movement.java` in the same way, then run `node tools/make-cases.mjs` and the tests.

Measured on a 12-thread laptop that also ran the test program:

| Rooms | Kettles | Average tick | Slowest 1% of ticks |
| --- | --- | --- | --- |
| 100 | 400 | 1.3 ms | over 3.4 ms |
| 400 | 1,600 | 10 to 13 ms | over 22 to 47 ms, which is too slow |

A tick must finish in 16.7 ms. The server allows 50 rooms by default.

## Put it online

The `Dockerfile` builds one image for any host that runs containers and supports WebSockets. The host's HTTPS address works without changes, because the page then uses `wss`. Rooms are kept in memory, so use one server, and expect a restart to end the games that are running.
