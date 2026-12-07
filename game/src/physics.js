// physics.js — the ball: dribble, pass, shot, bounce, tackle, goal detection.
import { goalMouth } from './pitch.js';

export function makeBall(pitch) {
  return {
    x: pitch.x + pitch.w / 2,
    y: pitch.y + pitch.h / 2,
    z: 0,            // height above the pitch (a shot rises)
    vz: 0,
    vx: 0,
    vy: 0,
    owner: null,     // player currently dribbling it
    lastTouch: null,
    trail: [],       // recent positions, for the pass/shot trail
    spin: 0,
    noTrap: null,    // the passer/shooter, briefly barred from re-trapping
    noTrapFrames: 0, // ...their own ball before it has left their feet
  };
}

const FRICTION = 0.42;   // per-second ground drag on the ball
const GRAVITY = 1500;    // px/s^2 pulling a risen ball back down

export function stepBall(ball, dt, pitch) {
  if (ball.noTrapFrames > 0) ball.noTrapFrames -= 1;
  else ball.noTrap = null;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.vx * 0.06;
    ball.y = o.y + o.vy * 0.06 + 14;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    ball.vz -= GRAVITY * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
    const drag = Math.max(0, 1 - FRICTION * dt);
    ball.vx *= drag;
    ball.vy *= drag;
    if (Math.hypot(ball.vx, ball.vy) < 8) { ball.vx = 0; ball.vy = 0; }
    // Keep the ball inside the pitch walls, except through a goal mouth.
    const gL = goalMouth(pitch, 'left');
    const gR = goalMouth(pitch, 'right');
    const inLeftMouth = ball.y > gL.yTop && ball.y < gL.yBot;
    const inRightMouth = ball.y > gR.yTop && ball.y < gR.yBot;
    if (ball.x < pitch.x && !inLeftMouth) { ball.x = pitch.x; ball.vx = Math.abs(ball.vx) * 0.55; }
    if (ball.x > pitch.x + pitch.w && !inRightMouth) { ball.x = pitch.x + pitch.w; ball.vx = -Math.abs(ball.vx) * 0.55; }
    if (ball.y < pitch.y) { ball.y = pitch.y; ball.vy = Math.abs(ball.vy) * 0.55; }
    if (ball.y > pitch.y + pitch.h) { ball.y = pitch.y + pitch.h; ball.vy = -Math.abs(ball.vy) * 0.55; }
  }
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;
}

// Distance from a point to the segment a->b: how clear a passing lane is.
export function segmentClearance(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

// A goal is scored when the ball crosses a goal line inside the mouth.
export function crossedGoalLine(ball, pitch) {
  const gL = goalMouth(pitch, 'left');
  const gR = goalMouth(pitch, 'right');
  if (ball.x < pitch.x - 6 && ball.y > gL.yTop && ball.y < gL.yBot) return 'away'; // into home goal
  if (ball.x > pitch.x + pitch.w + 6 && ball.y > gR.yTop && ball.y < gR.yBot) return 'home';
  return null;
}

export function passBall(ball, from, target, power = 520) {
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.vz = 0;
  ball.lastTouch = from;
  ball.noTrap = from;
  ball.noTrapFrames = 6;
}

export function shootBall(ball, from, goal, power, lift = 260) {
  const dx = goal.x - from.x;
  const dy = goal.yMid + (Math.random() * 60 - 30) - from.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.vz = lift;
  ball.lastTouch = from;
  ball.noTrap = from;
  ball.noTrapFrames = 6;
}

// A tackle pokes a loose ball away from its carrier.
export function tryTackle(ball, tackler, carrier) {
  if (!carrier || carrier === tackler) return false;
  if (tackler.tackleCd > 0) return false;
  const d = Math.hypot(ball.x - tackler.x, ball.y - tackler.y);
  if (d > 34) return false;
  tackler.tackleCd = 1.1;
  ball.owner = null;
  const dx = ball.x - tackler.x;
  const dy = ball.y - tackler.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * 320;
  ball.vy = (dy / len) * 320;
  ball.lastTouch = tackler;
  return true;
}

// Whoever is closest to a loose ball traps it (never the player who just
// passed or shot it, until the ball has left their feet).
export function trapCheck(ball, players) {
  if (ball.owner || ball.z > 26) return null;
  if (Math.hypot(ball.vx, ball.vy) > 620) return null; // too hot to trap
  let best = null;
  let bestD = 22;
  for (const p of players) {
    if (p === ball.noTrap && ball.noTrapFrames > 0) continue;
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best) {
    ball.owner = best;
    best.hasBall = true;
    ball.vx = 0;
    ball.vy = 0;
  }
  return best;
}

export function releaseBall(ball) {
  if (ball.owner) ball.owner.hasBall = false;
  ball.owner = null;
}
