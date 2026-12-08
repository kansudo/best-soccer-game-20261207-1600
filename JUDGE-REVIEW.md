# Judge review — Harbor Lights FC

Entry for best-soccer-game-20261207-1600 ($100, 50 places, free). Reviewed against the
ranked judge criteria in competition.yaml, after a two-axis code review (Standards + Spec)
whose findings were fixed and re-tested. Play-tested headlessly: a full match through
kickoff, a goal, half time, a corner, full time, play-again and pause — 17 checks, all
passing, zero console errors.

## 1. A complete soccer game, shown in screenshots — MET

All four screenshots (1280×720, 65–83 KiB each) show the same complete game, each in a
real, reachable state, with the cover now a play frame so the judge's first and largest
impression carries the whole checklist:

- Cover (1-play.jpg): scoreboard `1ST HALF HAR 1 – 0 RUS 17:06`, both goals with nets,
  teal Harbor Lights vs red Rustport Rovers, the ball at Voss's feet, the commentary
  ticker, the striped marked pitch.
- 2-start.jpg: the title over the pitch at kickoff, both teams in formation, 0–0, 00:00,
  difficulty select.
- 3-goal.jpg: `2ND HALF 2 – 1 67:24`, the `GOAL!` banner, confetti, the crowd up, the
  ball in the net.
- 4-end.jpg: the full-time panel — `Harbor Lights 3 – 2 Rustport Rovers`, scorers with
  minutes, and the stats table. The match ends, and the ending is shown.

The match itself is complete in code: kickoff → two 45:00 halves on the match clock →
half time with substitutes → full time with result and stats (`world.js` `endHalf`,
`startSecondHalf`). Restarts are all there: kickoff, goal kick, corner, throw-in
(`setpieces.js`).

## 2. Fun and depth — MET

- Passing that shapes a move: `passBall` scores teammates by direction, forwardness and
  distance with a lead on their run; click a teammate to pass straight to them.
- Pressing: the nearest opponent hunts the carrier, tackles pop the ball loose
  (`tackleWinRadius`), and on Legend the Rovers hunt in pairs.
- Shooting: aimable shots (Space, or click the pitch), rising ball, a keeper whose reach
  comes from the difficulty (`gkSave`) — a placed corner beats him, a central shot does not.
- Stamina that matters: sprint drains 22/s, recovery 9/s, under 25 stamina a player runs
  at 0.72× speed, and at half time anyone under 35 makes way for the bench
  (`doSubstitutions`).
- The AI dribbles, passes when pressed, shoots in range, and its keeper holds the line
  and rushes a loose ball. In the playtest the AI scored on its own.

## 3. Feel and polish — MET

- A pass travels (`passSpeed` up to 520 with a lifted ball); a shot rises (`shootRise`
  210, the ball lifts off its shadow and grows as it climbs — `render.js drawBall`).
- A crowd that reacts: the goal sets crowd excitement to 1, the dots jump, 190 confetti
  pieces burst in amber/teal/white, the `GOAL!` banner lands, and the WebAudio cheer
  swells. Saves and near misses draw a groan and a commentary line.
- Sounds are synthesised in code (whistle, kick, tackle, cheer) — no audio files, no
  network.

## 4. Look and originality — MET, with a known limit

- A pitch with marked areas: mowing stripes, boxes, spots, arcs and corner arcs, floodlit
  under a dusk sky with warm amber glow from the corners.
- Readable kits: teal vs red, numbers, amber goalkeepers, a white ball with pentagon spots
  and a shadow that reads at speed; the controlled player carries an amber ring and a
  stamina arc.
- Own art voice, nothing copied: all art is drawn in code, all clubs, players and lines
  are invented (Harbor Lights vs Rustport Rovers); no commercial game is referenced.
- Known limit (honest): players are numbered discs, not detailed sprites. The density
  of the match — two halves, set pieces, subs, stats, commentary — is where the entry
  competes, per the game's lesson that density/depth beats polish.

## 5. Structure — MET

13 source files, one clear job each, named for what they do: `config` (tuning + palette +
clubs + difficulties), `random` (seeded generator), `input` (keyboard + pointer),
`audio` (synth sounds), `world` (the match: state, physics, clock, stamina, stats),
`ai` (behaviour), `setpieces` (restarts), `commentary` (the ticker), `render` (the
pitch, the crowd, the players, the ball), `ui` (score bug, menus, result screen),
`shots` (the `?shot=` scenes), `main` (boot + loop). The dossier outline shows exactly
these names. `vendor/makefun-game.ts` is the kit copy, byte-identical.

## Screening factors

- Usage-line completeness: the build is this session's own work — every game file was
  written here, run headlessly (17/17 checks), and genuinely revised in-session
  (keeper reach, clock half-offset, corner-arc angles, click handling, difficulty
  wiring). No partial usage lines.
- Contender-ness: the entry is a complete, playable game that reaches the judge on
  criterion 1 at first glance (cover = play frame with scoreboard, clock, both teams,
  ball), so it is not a screening-out candidate.
- No network: no `http/https/fetch` anywhere in `game/`; only a `data:` favicon and
  relative `./src/*.js` imports. No copied commercial material. MIT LICENSE, owner
  wallet present, README badges in live slug-prefixed format with a Markdown bounty link.

## Verdict — at the prize line

All five ranked criteria are met, the two-axis review's must-fix findings are fixed and
re-tested, and the screenshots show a complete match from kickoff to full time. The
entry is built to compete for the top 10 (playable on makefun.gg) and the paid places:
its cover wins criterion 1 at a glance, and its depth (passing, pressing, stamina,
subs, set pieces, stats) is what wins the comparisons after that.
