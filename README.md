# Harbor Lights FC

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/kansudo/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/kansudo/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A floodlit five-a-side soccer derby for the [Make the best soccer game](https://make.fun/c/best-soccer-game-20261207-1600) bounty on make.fun.

Harbor Lights vs Rustport Rovers under the lights at the harbour ground: two 45-minute
halves on a fast match clock, a keeper who reads your shots, tired legs, half-time
substitutes, and a crowd that rises when the ball crosses the line.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with `node serve.ts` and open
http://localhost:8080). No network requests, no build step — static files only.

- Move with WASD or the arrow keys. Shift sprints — it drains stamina, and tired legs are
  slower until they recover.
- Space shoots toward the goal (click the pitch to aim at a spot instead). X passes to the
  best teammate in the direction you are moving; click a teammate to pass straight to them.
- C tackles: time it as the carrier comes close and the ball pops loose.
- Q switches to the teammate nearest the ball. P pauses, R restarts, M toggles sound.
- Pick a difficulty on the title screen (1 Amateur, 2 Pro, 3 Legend) — it moves the Rovers'
  pressing, their finishing and their keeper, never your touch.

## The match

Kickoff, then two halves of 90 real seconds each (the clock reads 45:00 a half). Goals bring
a celebration, confetti and the harbour end on its feet, then a kickoff to the team that
conceded. Balls out over the goal line become goal kicks or corners; balls out over the
touchline become throw-ins. At half time, any player under 35 stamina makes way for the
bench. Full time brings the result, the scorers and the match stats: shots, on target,
passes, possession, corners and saves.

The AI defends in shape, presses with its nearest player, dribbles and passes under
pressure, shoots in range, and its keeper holds the line and rushes a loose ball. Your
teammates hold the same shape and run for a pass. Sounds — whistle, kick, crowd — are
synthesised in code; there are no audio files.

## Files

- `game/index.html` — the page and its canvas.
- `game/src/main.js` — boot and the one loop: input, fixed steps, screens, screenshots.
- `game/src/world.js` — the match: state, physics, clock, stamina, stats, goals.
- `game/src/ai.js` — how every player who is not under your thumbs behaves.
- `game/src/setpieces.js` — kickoff, goal kick, corner and throw-in.
- `game/src/render.js` — the floodlit pitch, the crowd, the players and the ball.
- `game/src/ui.js` — the score bug, the ticker, the menus and the result screen.
- `game/src/commentary.js` — the lower-third lines the match says about itself.
- `game/src/audio.js` — small WebAudio sounds; no audio files.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/shots.js` — the `?shot=` scenes behind the screenshots.
- `game/src/config.js` — tuning numbers, the palette, the two clubs, the difficulties.
- `game/src/random.js` — the seeded random generator.
