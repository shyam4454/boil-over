# Boil Over

Kettles with jetpacks, fighting in a kitchen. It runs in the browser: start a game, send your friends the link, and play on a phone, tablet or computer. If nobody is around, there are bots.

**Play it: https://play.shyamjoy.com**
(It's on a free server that falls asleep, so the first load can take a minute.)

![Five kettles fight in the kitchen](docs/game.png)

Flying and shooting use the same water, so every shot leaves you less to escape with. Three hits and you boil over. Along the way there are toast launchers, soap, bubble guns, and microwaves that teleport you across the kitchen.

## Controls

| | Keyboard | Touch |
| --- | --- | --- |
| Fly and move | W, A, D or arrows | Drag with your left thumb |
| Drop through a shelf | S | Drag down |
| Shoot | F or a mouse click | Press on the right side |
| Next weapon | Q | Tap the weapon bar |

## Run it yourself

You need Java 21 or newer, with `JAVA_HOME` pointing to it. The first start downloads the rest.

| | Mac or Linux | Windows |
| --- | --- | --- |
| Start on http://localhost:8080 | `sh run.sh` | `run.bat` |
| Run the tests | `sh check.sh` | `check.bat` |

## How it works

The server is Java with Spring Boot. The browser side is plain JavaScript and a canvas, with no framework.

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

The hard part was making it feel instant while the server stays in charge:

- **No cheating by moving yourself.** The browser only sends which buttons you hold. The server works out the rest, 60 times a second.
- **Your kettle doesn't wait for the server.** The browser moves it right away and corrects it when the answer arrives.
- **If it looked like a hit, it counts.** The server checks your shot against what was on your screen at that moment, up to a quarter of a second back.
- **Same rules in two languages.** Movement exists in Java and JavaScript, and a test compares 15,000 steps to make sure they match exactly.

Games live in memory, so a restart ends them. That also means one server only, for now.

## More

- [How it works in detail](docs/how-it-works.md): all items and rules, the messages, the files and load tests
- [Audit](docs/audit.md): what I checked for security and speed, and what is still open
