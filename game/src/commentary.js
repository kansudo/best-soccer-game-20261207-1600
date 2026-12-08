// The lower-third commentary: every line the game says about itself, kept to the last few
// so the ticker never outruns the match. Lines are written for the two clubs, not for any
// real team, and the scorers list is what the full-time screen prints.
const GOAL_LINES = [
  '{scorer} finds the net — the floodlights catch the amber shirts!',
  'GOAL! {scorer} buries it and the harbour end erupts!',
  '{scorer} — clinical! The keeper had no chance.',
  'It is in! {scorer} wheels away as the crowd rises!',
];
const SAVE_LINES = [
  'What a save! {keeper} stretches and claws it away.',
  '{keeper} reads it all the way — strong hands!',
  'Denied! {keeper} gets down low to keep it out.',
];
const NEAR_LINES = [
  'Inches wide! {shooter} curls it past the post.',
  'Off the woodwork! The goal frame is still shaking.',
  'So close — {shooter} lifts it just over the bar.',
];
const FLAVOR = [
  'The harbour lights hum over a full house tonight.',
  'A cold wind off the water, but nobody in the stands is leaving.',
  'The Rovers press high; the Lights try to play through them.',
  'Both benches are on their feet for this one.',
  'The ball zips across the striped turf under the lights.',
];

export function createCommentary(random) {
  const feed = [];
  function push(text) {
    feed.push(text);
    if (feed.length > 4) feed.shift();
  }
  return {
    feed,
    push,
    goal(scorer, teamName) {
      push(random.pick(GOAL_LINES).replace('{scorer}', scorer));
      push(`${teamName} celebrate in front of their own fans.`);
    },
    save(keeper) { push(random.pick(SAVE_LINES).replace('{keeper}', keeper)); },
    nearMiss(shooter) { push(random.pick(NEAR_LINES).replace('{shooter}', shooter)); },
    kickoff(teamName) { push(`${teamName} get us under way under the lights.`); },
    halfTime(home, away) { push(`Half time: ${home}–${away}. The managers reach for the board.`); },
    sub(name, off, teamName) { push(`Change for ${teamName}: ${name} on for the tiring ${off}.`); },
    corner(teamName) { push(`Corner for ${teamName} — the box fills up.`); },
    flavor() { push(random.pick(FLAVOR)); },
    fullTime(home, away) { push(`Full time: ${home} ${away}. The harbour lights stay on a little longer.`); },
  };
}
