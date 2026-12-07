# soccer-90-second-derby

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Orchdhaaa/soccer-90-second-derby/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Orchdhaaa/soccer-90-second-derby/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**MEME CITY FC vs ALGORITHM UTD — The 90-Second Derby.** A complete 5v5 soccer game that plays offline in a desktop browser. The away team is literally The Algorithm, and the commentator knows an AI judge is watching.

A full 90:00 match compressed into 120 seconds of real time. Chain three passes to **shape the move** — a shaped shot flies harder. Sprinting drains stamina; gassed players are slow and shoot soft. Pass, press, tackle, shoot: the ball travels with a visible trail, shots rise off the turf, and the crowd bounces when the net ripples.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 — press Enter to kick off. WASD / arrows move, SPACE pass, J or click shoot, SHIFT sprint, K tackle, M mute, R rematch after full time.

## How it plays

- **Pitch, two goals, two teams, a ball, a scoreboard and a clock** — all on screen, and the match ends at full time with a result screen and match stats.
- **Passing** builds the SHAPE meter; three linked passes shape the move and supercharge the next shot. Losing the ball breaks the chain.
- **Pressing** — the nearest two opponents hunt the carrier; a timed tackle pokes the ball loose.
- **Stamina** — sprinting drains it, jogging restores it. Low stamina means slower runs and softer shots.
- **Feel** — passes travel with a trail, shots rise (the ball's shadow shrinks as it climbs), the crowd roars and confetti falls on every goal, and a sarcastic AI commentator narrates it all.
- **Sound** — every whistle, kick and cheer is synthesized live with WebAudio. No audio files, no network.

---

<sub>Entered on [make.fun](https://make.fun/?ref=1kansq7j&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
