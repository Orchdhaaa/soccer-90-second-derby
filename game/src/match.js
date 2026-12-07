// match.js — the match itself: clock, score, phases, control, events.
import { PITCH, goalMouth } from './pitch.js';
import { makeTeams } from './teams.js';
import { makeBall, stepBall, crossedGoalLine, passBall, shootBall, tryTackle, trapCheck, releaseBall, segmentClearance } from './physics.js';
import { makeMeters, drainStamina, staminaFactor, noteCompletedPass, noteTurnover, spendShape } from './stamina.js';
import { stepAI } from './ai.js';
import { makeCrowd, crowdCheer, stepCrowd } from './crowd.js';
import { makeCommentary, say } from './commentary.js';
import { makeAudio, sfx } from './audio.js';

export const MATCH_SECONDS = 120; // real seconds for a 90:00 match clock

export function makeMatch() {
  const pitch = PITCH;
  const { home, away } = makeTeams(pitch);
  return {
    pitch,
    home,
    away,
    ball: makeBall(pitch),
    crowd: makeCrowd(pitch),
    commentary: makeCommentary(),
    audio: makeAudio(),
    meters: makeMeters(),
    phase: 'title',        // title | play | goal | fulltime
    phaseAt: 0,
    clock: 0,              // match clock, 0..90:00 in match minutes
    elapsed: 0,            // real seconds played
    score: { home: 0, away: 0 },
    controlled: null,      // home player the human drives
    banner: '',
    bannerSub: '',
    bannerUntil: 0,
    resultLine: '',
    stats: { passes: 0, shots: 0, tackles: 0, bestChain: 0 },
    lastCarrier: null,
    kickoffDone: false,
  };
}

function allPlayers(match) {
  return [...match.home, ...match.away];
}

function resetPositions(match, scorer) {
  // Back to formation for a kickoff; the conceding team restarts.
  const { home, away } = match;
  for (const p of allPlayers(match)) {
    p.x = p.hx;
    p.y = p.hy;
    p.vx = 0;
    p.vy = 0;
    p.hasBall = false;
  }
  const ball = match.ball;
  ball.x = match.pitch.x + match.pitch.w / 2;
  ball.y = match.pitch.y + match.pitch.h / 2;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.trail = [];
  releaseBall(ball);
  const restartTeam = scorer === 'home' ? away : home;
  const kicker = restartTeam.find((p) => p.role === 'fw') || restartTeam[2];
  // The kicker stands on the centre spot with the ball, as a real kickoff.
  kicker.x = match.pitch.x + match.pitch.w / 2;
  kicker.y = match.pitch.y + match.pitch.h / 2;
  kicker.vx = 0;
  kicker.vy = 0;
  // Everyone else keeps 220px off the centre spot: opponents must not stand
  // on top of the kickoff, or the first pass is intercepted at once.
  const cx = match.pitch.x + match.pitch.w / 2;
  const cy = match.pitch.y + match.pitch.h / 2;
  for (const p of allPlayers(match)) {
    if (p === kicker) continue;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const d = Math.hypot(dx, dy);
    if (d < 220 && d > 0.01) {
      p.x = cx + (dx / d) * 220;
      p.y = cy + (dy / d) * 220;
    } else if (d <= 0.01) {
      p.x = cx + 220;
    }
  }
  ball.owner = kicker;
  kicker.hasBall = true;
  match.controlled = home.find((p) => p.role === 'mf');
  match.lastCarrier = kicker;
  match.graceUntil = 0; // set by the caller with the current time
}

export function startMatch(match, now) {
  match.phase = 'play';
  match.phaseAt = now;
  match.elapsed = 0;
  match.clock = 0;
  match.score = { home: 0, away: 0 };
  match.meters = makeMeters();
  match.stats = { passes: 0, shots: 0, tackles: 0, bestChain: 0 };
  resetPositions(match, null);
  match.kickoffDone = true;
  match.graceUntil = now + 2.0; // a beat of protection so the kickoff is playable
  say(match.commentary, 'kickoff', now, 4);
  sfx.whistle(match.audio);
}

function onGoal(match, side, now) {
  const scorer = side === 'home' ? 'home' : 'away';
  match.score[scorer] += 1;
  match.phase = 'goal';
  match.phaseAt = now;
  match.banner = 'GOOOAL!';
  match.bannerSub = (scorer === 'home' ? 'MEME CITY' : 'ALGORITHM UTD') +
    ' score — ' + match.score.home + ' : ' + match.score.away;
  match.bannerUntil = now + 2.6;
  crowdCheer(match.crowd, 1);
  say(match.commentary, 'goal', now, 3);
  sfx.goal(match.audio);
  noteTurnover(match.meters);
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.vz = 0;
  match.ball.x = Math.max(match.pitch.x + 8, Math.min(match.pitch.x + match.pitch.w - 8, match.ball.x));
}

function endMatch(match, now) {
  match.phase = 'fulltime';
  match.phaseAt = now;
  const { home, away } = match.score;
  if (home > away) match.resultLine = 'MEME CITY WIN THE DERBY! The Algorithm files a bug report.';
  else if (away > home) match.resultLine = 'ALGORITHM UTD WIN. The judge has logged your defeat. Twice.';
  else match.resultLine = 'A DRAW. The Algorithm calls it a win. It would.';
  say(match.commentary, home === away ? 'draw' : 'fulltime', now, 5);
  sfx.whistle(match.audio, true);
}

function onEvent(match, kind, p, target, now) {
  if (kind === 'pass') {
    match.stats.passes += 1;
    sfx.pass(match.audio);
    if (match.meters.chain + 1 >= 3) say(match.commentary, 'shaped', now);
  }
  if (kind === 'shot') {
    match.stats.shots += 1;
    sfx.kick(match.audio);
    say(match.commentary, 'shot', now);
  }
}

export function humanPass(match, now) {
  const c = match.controlled;
  const ball = match.ball;
  if (match.phase !== 'play' || !c || ball.owner !== c) return;
  // Best mate: forward progress, but only down a lane no opponent stands in.
  let best = null;
  let bestScore = -Infinity;
  for (const m of match.home) {
    if (m === c || m.role === 'gk') continue;
    const d = Math.hypot(m.x - c.x, m.y - c.y);
    if (d < 50) continue;
    let clearance = Infinity;
    for (const f of match.away) {
      clearance = Math.min(clearance, segmentClearance(f.x, f.y, c.x, c.y, m.x, m.y));
    }
    if (clearance < 30) continue; // lane is blocked; do not feed the press
    const forward = m.x - c.x;
    const s = forward * 1.2 - d * 0.2 + Math.min(clearance, 120) + Math.random() * 40;
    if (s > bestScore) { bestScore = s; best = m; }
  }
  if (!best) return;
  const dist = Math.hypot(best.x - c.x, best.y - c.y);
  const power = Math.max(320, Math.min(560, dist * 2.0));
  passBall(ball, c, best, power);
  c.hasBall = false;
  c.passCd = 0.7;
  match.stats.passes += 1;
  sfx.pass(match.audio);
  match._passTarget = best;
  match._passFrom = c;
}

export function humanShoot(match, now) {
  const c = match.controlled;
  const ball = match.ball;
  if (match.phase !== 'play' || !c || ball.owner !== c) return;
  const goal = goalMouth(match.pitch, 'right');
  const bonus = spendShape(match.meters);
  const dist = Math.hypot(goal.x - c.x, goal.yMid - c.y);
  const power = Math.min(900, 560 + (420 - dist) * 0.9) * bonus * staminaFactor(c);
  shootBall(ball, c, goal, power, 300);
  c.hasBall = false;
  match.stats.shots += 1;
  sfx.kick(match.audio);
  say(match.commentary, 'shot', now);
}

export function humanTackle(match, now) {
  const c = match.controlled;
  const ball = match.ball;
  if (match.phase !== 'play' || !c || !ball.owner || ball.owner.home) return;
  if (now < (match.graceUntil || 0)) return; // no tackling straight off a kickoff
  if (tryTackle(ball, c, ball.owner)) {
    match.stats.tackles += 1;
    sfx.tackle(match.audio);
    say(match.commentary, 'tackle', now);
  }
}

// Pick the home outfielder nearest the ball for the human to drive.
function pickControlled(match) {
  if (match.phase !== 'play') return;
  if (match.ball.owner && match.ball.owner.home && match.ball.owner.role !== 'gk') {
    match.controlled = match.ball.owner;
    return;
  }
  let best = null;
  let bd = Infinity;
  for (const p of match.home) {
    if (p.role === 'gk') continue;
    const d = Math.hypot(match.ball.x - p.x, match.ball.y - p.y);
    if (d < bd) { bd = d; best = p; }
  }
  if (best) match.controlled = best;
}

export function stepMatch(match, input, dt, now) {
  const ball = match.ball;
  stepCrowd(match.crowd, dt);

  if (match.phase === 'goal') {
    stepBall(ball, dt, match.pitch);
    if (now - match.phaseAt > 2.6) {
      resetPositions(match, match.score.home > match.score.away ? 'home' : 'away');
      match.phase = 'play';
      match.phaseAt = now;
      match.graceUntil = now + 2.0;
      say(match.commentary, 'kickoff', now, 3);
    }
    return;
  }
  if (match.phase !== 'play') return;

  // Clock: 120 real seconds = 90 match minutes.
  match.elapsed += dt;
  match.clock = Math.min(90, (match.elapsed / MATCH_SECONDS) * 90);
  if (match.elapsed >= MATCH_SECONDS) {
    endMatch(match, now);
    return;
  }

  // Human-controlled player.
  pickControlled(match);
  const c = match.controlled;
  if (c) {
    const sprinting = input.sprint && c.stamina > 1;
    drainStamina(c, sprinting, dt);
    const sp = c.speed * (sprinting ? 1.42 : 1) * staminaFactor(c);
    let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const len = Math.hypot(mx, my) || 1;
    mx /= len;
    my /= len;
    c.vx = mx * sp;
    c.vy = my * sp;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.x = Math.max(match.pitch.x + 12, Math.min(match.pitch.x + match.pitch.w - 12, c.x));
    c.y = Math.max(match.pitch.y + 12, Math.min(match.pitch.y + match.pitch.h - 12, c.y));
    c.tackleCd = Math.max(0, c.tackleCd - dt);
    c.passCd = Math.max(0, c.passCd - dt);
  }

  // Everyone else thinks.
  for (const p of allPlayers(match)) {
    if (p === c) continue;
    stepAI(p, {
      ball,
      pitch: match.pitch,
      match,
      mates: p.home ? match.home : match.away,
      foes: p.home ? match.away : match.home,
      meters: match.meters,
      now,
      onEvent: (kind, pl, tgt) => onEvent(match, kind, pl, tgt, now),
    }, dt);
    drainStamina(p, false, dt);
  }

  // Ball + trapping + pass completion.
  stepBall(ball, dt, match.pitch);
  const trapped = trapCheck(ball, allPlayers(match));
  if (trapped) {
    if (match._passFrom && trapped !== match._passFrom) {
      // Only the home team's completed passes build the SHAPE meter:
      // the meter rewards the player shaping a move, not the Algorithm.
      if (trapped.home && match._passFrom.home) {
        noteCompletedPass(match.meters, now);
        match.stats.bestChain = Math.max(match.stats.bestChain, match.meters.chain);
        if (match.meters.chain >= 3) say(match.commentary, 'shaped', now);
      } else if (!trapped.home && match._passFrom.home) {
        // A home pass intercepted: the move breaks.
        noteTurnover(match.meters);
      }
    }
    match._passTarget = null;
    match._passFrom = null;
    // A goalkeeper trapping a shot is a save: the crowd murmurs.
    if (trapped.role === 'gk') {
      match.crowd.excitement = Math.max(match.crowd.excitement, 0.35);
      say(match.commentary, 'save', now);
      sfx.save(match.audio);
    }
  }
  if (match.lastCarrier && ball.owner && ball.owner !== match.lastCarrier) {
    match.lastCarrier = ball.owner;
  } else if (!ball.owner) {
    match.lastCarrier = null;
  }

  const goal = crossedGoalLine(ball, match.pitch);
  if (goal) {
    releaseBall(ball);
    onGoal(match, goal, now);
  }
}
