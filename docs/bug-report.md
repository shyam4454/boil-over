# Boil Over bug report

Checked on 26 December 2026, version `308e548`.

**All of them are now closed.** The descriptions below show how the game behaved before, and what I suggested then. This is what happened:

| # | Result |
| --- | --- |
| 1, 3 | Each browser gets a secret key. With it, a new connection gets its number, name and score back for two minutes. A silent player lets go of every button after half a second, and is gone after 10 to 20 seconds |
| 2 | An empty room waits 10 minutes. If there is no space, one that has been empty for a minute makes room |
| 4 | 10 rooms for each internet address. Checked on the live server, also with a false address |
| 5 | The game compresses its own messages, because the option of the WebSocket does not get through the network of Render. About 36 kB a second became 10 to 13 |
| 6 | A hidden page connects again only when somebody looks at it |
| 7 | The number of a player who has left stays reserved for two minutes, which is longer than the pause between two rounds |
| 8, 9, 13, 14, 15, 17 | Fixed as suggested |
| 10 | Mostly a false alarm. My first test had no graphics card. With one, the game keeps 60 pictures a second even on a processor slowed four times (7.7 ms for a picture, now 6.8 ms) |
| 11 | The kitchen is drawn again only when the size has been still for 0.2 seconds |
| 12 | The server logs the error and stops, so that the host can start a fresh one |
| New | A shot could hurt a kettle that it only passed. In my test, 29 of 41 hits did not visibly touch on the shooter's screen. Now it is 1 of 127. The server looks at the moment that the shooter saw, the hit area is round, and shots are drawn until they touch |
| 16 | No change needed. The page encodes every address itself, so a player sees "That game has ended" |

**Proven** means that I made the bug happen on a local copy. **From the code** means that I read it but did not make it happen.

| # | Severity | Problem | Evidence |
| --- | --- | --- | --- |
| 1 | High | A player who loses signal stays as a ghost and can be locked out | Proven |
| 2 | High | An invite link dies one minute after the last player's page closes | Proven |
| 3 | High | Reconnecting loses your score | Proven |
| 4 | High | One computer can use up all 50 rooms | Proven |
| 5 | Medium | Game messages are not compressed | Measured |
| 6 | Medium | A hidden tab keeps its place and its room | Proven |
| 7 | Medium | A newcomer can be shown somebody else's win | Proven |
| 8 | Medium | Practice can suddenly turn into an online game | Proven |
| 9 | Medium | Browser shortcuts are blocked and control the kettle | Proven |
| 10 | Medium | Drawing is slow on a weak processor | Measured, without a graphics card |
| 11 | Medium | The whole kitchen is redrawn on every small resize | Proven |
| 12 | Medium | One serious Java error could stop every room | From the code |
| 13 | Low | Lifting a second finger stops the first one from shooting | Proven |
| 14 | Low | The right mouse button shoots | Proven |
| 15 | Low | Room codes in small letters, or with a space, are refused | Proven |
| 16 | Low | A broken `%` in a hand-made address drops the connection without a reason | Proven |
| 17 | Low | Without `AudioContext`, each key press can log an error | Seen in a test build of WebKit |

## High

### 1. Ghost players
- **Reproduce:** fill a room with six players. Let one lose its network while holding Fly and Right, so that no "close" reaches the server. Join again from that device.
- **Result:** "full". After 41 seconds the old kettle is still there, with both buttons still held.
- **Cause:** the server waits `idle-timeout=5m`, and `InputQueue.next()` repeats the last buttons for ever. The browser itself gives up after 5 seconds.
- **Fix:** let go of the buttons after about half a second of silence, and remove a silent player after about 10 seconds. A hidden tab is also silent, so fix it together with 6.

### 2. Invite links that die
- **Reproduce:** create a room, close the page, wait 64 seconds and open the invite link.
- **Result:** "That game has ended". A phone can cause this when the host leaves the browser to send the link.
- **Cause:** `empty-room-timeout=1m`.
- **Fix:** keep an empty room for about 10 minutes. An empty room does almost no work. Do 4 first, or unused rooms fill the server.

### 3. Score lost after a reconnect
- **Reproduce:** score 4 points, lose the connection and let the page connect again.
- **Result:** you come back with 0 points.
- **Cause:** `Room.leave` forgets the player, and `join` always makes a new one.
- **Fix:** give each browser a secret random key in the welcome message. Keep its player for 30 seconds, and give it back to the same key. This also solves the lock-out in 1.

### 4. All rooms used by one computer
- **Reproduce:** send `POST /api/rooms` again and again.
- **Result:** after about 50 rooms, everybody gets 503 until the rooms close. It can be repeated.
- **Cause:** there is a limit for the whole server, but none for each address.
- **Fix:** limit new rooms for each address with the `MessageLimit` class that we already have. Check first which header from Render can be trusted for the address.

## Medium

### 5. Traffic
One player in a room with bots downloads **35.6 kB a second** (31.6 on the live game). In a simulation, compression made the same messages **2.5 kB a second**, about 14 times smaller. The live server does not offer WebSocket compression. Measure the extra processor time and memory before turning it on.

### 6. Hidden tabs
- **Reproduce:** start with `--boilover.idle-timeout=6s`, join, and stop the page from drawing, as a hidden tab does.
- **Result:** the server closes the connection, and the page connects again, over and over. The room never becomes empty.
- **Fix:** do not reconnect while the page is hidden. Connect again when it becomes visible.

### 7. Wrong winner
- **Reproduce:** player 1 wins and leaves. A new person joins before the next round.
- **Result:** the newcomer gets number 1 and the server still sends `winnerId: 1`, so the page would say "You win!".
- **Fix:** do not give out the winner's number until the next round.

### 8. Practice turns into an online game
- **Reproduce:** on a slow connection press **Normal bots**, then **Practise alone** before the room is ready.
- **Result:** practice starts, and seconds later you are moved into the online game.
- **Cause:** `setButtonsDisabled` in `menu.js` leaves out the practice button.

### 9. Browser shortcuts
Ctrl+F, Ctrl+S, Ctrl+D and Alt+Left are blocked and move the kettle or shoot. **Fix:** ignore keys while Ctrl, Alt or Meta is held.

### 10. Slow drawing
On a phone-sized screen, one picture took 7.6 ms, and **49 ms** with the processor slowed four times. 60 pictures a second allows 16.7 ms. The test browser had no graphics card, so a real phone may be much faster. Most of the time seems to go to painting the large kitchen picture. **Try:** copy only the visible part, then measure on a real phone.

### 11. Redrawing on resize
Ten small height changes redrew the 7248 x 1359 kitchen nine times, 39 MB each. **Fix:** wait until the size has been still for a moment.

### 12. The game loop can stop
`Rooms.tick` catches `RuntimeException` but not `Error`. An `Error` would escape, and Java then never runs the loop again, without a message. **Fix:** log it and let the server stop, so that the host restarts it.

## Low

- **13:** `shootPointer` remembers only one finger. Keep a set of fingers instead.
- **14:** ignore every mouse button except the left one.
- **15:** remove spaces and use capital letters before looking for the room.
- **16:** treat an address that cannot be decoded as "room not found".
- **17:** check that `AudioContext` exists.

## What is healthy

- 3.6 million random kettle steps: nobody got stuck, left the kitchen, jumped to a wrong place, or had wrong water, heat or score.
- 18 games in one tab: no growth in event listeners or page elements, one open connection, and steady memory.
- 45 rooms with bots for 22 seconds: 1.1 ms for each step on this computer, of 16.7 ms allowed. No lost connections.
- Too long and binary messages are closed cleanly.
- No player is the host, so nobody's exit can stop a game.
- The game runs in WebKit, which is the engine inside Safari.

## Not checked

- Real phones, and how the sounds sound.
- Firefox. Its test version did not start on this computer.
- Load on the live Render server, which is smaller than this computer.
- React and promise problems on the server do not apply: the page is plain JavaScript and the server is Java.

## Suggested order

1. Connections: 4, 1, 3, 2 and 6, because they depend on each other.
2. Small safe fixes: 7, 8, 9, 12, 13, 14, 15, 16 and 17.
3. Speed: 5, 10 and 11, with a measurement before and after each one.
