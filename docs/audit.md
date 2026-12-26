# Audit before release

Checked on 26 December 2026. The earlier bugs are in [bug-report.md](bug-report.md).

## Found and fixed

| Area | Problem | Fix |
| --- | --- | --- |
| Security | The answers had no security headers | `SecurityHeaders.java`: only our own scripts run, and no other website can show the game inside its page |
| Load | The server allowed 50 rooms, whatever its speed | If the average tick takes more than 8 ms, it takes no new rooms until it is faster again |
| Game | Shots and soda cans of a player who had left could still score, and even end a round | They disappear with their owner |
| Phone | The kettles flew through the words of the start screen | The dark part behind the words grows with them |
| Phone | On its side, the start screen scrolled and the © line covered a button | A shorter layout that fits from 568 x 320 |
| Phone | The buttons in the bar did not fit on small screens | Shorter words, and a line through the word means "off" |
| Phone | A long press could select words, and two quick taps could zoom | Both are switched off |

## Checked, nothing to fix

- None of the 43 libraries has a known security problem in the OSV database.
- No password or key is in the Git history.
- Player names are cleaned by the server and never written as HTML.
- Errors do not show anything about the inside of the server.
- The start page needs 90 kB, and appears in about 2 seconds on a slow phone network.
- The live server sent a perfect 20 messages a second with 9 rooms and 45 kettles.

## Still open

- Nobody has tested the game on real phones or in Firefox.
- The live server has not been measured with more than 9 rooms.
- Games live in memory. A restart or a new version ends them, and a second server could not share them.
- On a slow connection, a few real hits look like near misses.
