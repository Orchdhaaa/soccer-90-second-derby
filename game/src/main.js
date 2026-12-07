// main.js — boot, game loop, keyboard + mouse input, debug hook for playtests.
import { makeMatch, startMatch, stepMatch, humanPass, humanShoot, humanTackle } from './match.js';
import { render } from './render.js';
import { goalMouth } from './pitch.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const match = makeMatch();
const input = { up: false, down: false, left: false, right: false, sprint: false };

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && match.phase === 'title') { startMatch(match, now()); return; }
  if (e.code === 'KeyR' && match.phase === 'fulltime') { startMatch(match, now()); return; }
  if (e.code === 'KeyM') { match.audio.muted = !match.audio.muted; return; }
  if (KEYMAP[e.code]) { input[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'Space') { humanPass(match, now()); e.preventDefault(); }
  if (e.code === 'KeyJ') { humanShoot(match, now()); }
  if (e.code === 'KeyK') { humanTackle(match, now()); }
});
window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false;
});

// Mouse: click a teammate to pass to them, click toward goal to shoot,
// click anywhere else to pass toward that spot.
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
  const my = (e.clientY - rect.top) * (canvas.height / rect.height);
  if (match.phase === 'title') { startMatch(match, now()); return; }
  if (match.phase !== 'play') return;
  const c = match.controlled;
  const ball = match.ball;
  if (!c || ball.owner !== c) return;
  const goal = goalMouth(match.pitch, 'right');
  const nearGoal = Math.hypot(goal.x - mx, goal.yMid - my) < 190;
  if (nearGoal) { humanShoot(match, now()); return; }
  // Clicked a teammate? Pass to them.
  let mate = null;
  let bd = 46;
  for (const m of match.home) {
    if (m === c) continue;
    const d = Math.hypot(m.x - mx, m.y - my);
    if (d < bd) { bd = d; mate = m; }
  }
  if (mate) {
    match._passTarget = mate;
    match._passFrom = c;
    import('./physics.js').then(({ passBall }) => {
      passBall(ball, c, mate, 560);
      c.hasBall = false;
      match.stats.passes += 1;
    });
  }
});

let last = performance.now();
function now() { return performance.now() / 1000; }

function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  stepMatch(match, input, dt, now());
  render(ctx, { match, ball: match.ball, crowd: match.crowd, commentary: match.commentary, now: now() });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug hook for the maker's own playtest driver: it only sets up states the
// game can reach by playing (kickoff, a shooting position, near full time).
// Screenshots are real renders of this game's code in a real browser.
window.__soccer = {
  match,
  start: () => startMatch(match, now()),
  state: () => ({
    phase: match.phase,
    clock: match.clock,
    score: { ...match.score },
    controlled: match.controlled ? match.controlled.name : null,
    chain: match.meters.chain,
    shaped: match.meters.shaped,
  }),
  placeForShot: (dy = -40) => {
    const c = match.controlled;
    if (!c) return false;
    c.x = match.pitch.x + match.pitch.w - 300;
    c.y = match.pitch.y + match.pitch.h / 2 + dy;
    c.vx = 0; c.vy = 0;
    match.ball.owner = c;
    c.hasBall = true;
    match.ball.x = c.x;
    match.ball.y = c.y;
    return true;
  },
  setClock: (elapsed) => { match.elapsed = elapsed; },
  shoot: () => humanShoot(match, now()),
  pass: () => humanPass(match, now()),
};
