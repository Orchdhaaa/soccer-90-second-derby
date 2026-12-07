// ai.js — every non-controlled player: press, pass, shoot, hold shape, keep goal.
import { goalMouth } from './pitch.js';
import { passBall, shootBall, tryTackle, segmentClearance } from './physics.js';

function moveToward(p, tx, ty, dt, speedMul = 1) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const sp = p.speed * speedMul;
  p.vx = (dx / d) * sp;
  p.vy = (dy / d) * sp;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

function clampToPitch(p, pitch) {
  p.x = Math.max(pitch.x + 12, Math.min(pitch.x + pitch.w - 12, p.x));
  p.y = Math.max(pitch.y + 12, Math.min(pitch.y + pitch.h - 12, p.y));
}

function nearestOpponent(ball, foes) {
  let best = null;
  let bd = Infinity;
  for (const f of foes) {
    const d = Math.hypot(ball.x - f.x, ball.y - f.y);
    if (d < bd) { bd = d; best = f; }
  }
  return { best, bd };
}

function bestPassTarget(p, mates, foes) {
  // Prefer a mate further upfield with space around them, down a clear lane.
  let best = null;
  let score = -Infinity;
  for (const m of mates) {
    if (m === p) continue;
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d < 60 || d > 460) continue;
    let clearance = Infinity;
    for (const f of foes) {
      clearance = Math.min(clearance, segmentClearance(f.x, f.y, p.x, p.y, m.x, m.y));
    }
    if (clearance < 30) continue;
    const forward = p.home ? m.x - p.x : p.x - m.x;
    const s = forward * 1.4 - d * 0.25 + Math.min(clearance, 120) + Math.random() * 60;
    if (s > score) { score = s; best = m; }
  }
  return best;
}

export function stepAI(p, ctx, dt) {
  const { ball, pitch, mates, foes, meters, now, onEvent } = ctx;
  p.tackleCd = Math.max(0, p.tackleCd - dt);
  p.passCd = Math.max(0, p.passCd - dt);
  const myGoal = goalMouth(pitch, p.home ? 'left' : 'right');
  const oppGoal = goalMouth(pitch, p.home ? 'right' : 'left');
  const ballDist = Math.hypot(ball.x - p.x, ball.y - p.y);

  if (p.role === 'gk') {
    // Shuffle along the goal line tracking the ball — with a human flaw: the
    // keeper reads the ball a beat late and guesses a few pixels off, so a
    // well-placed shot beats them. On a fast ball close in, they dive at it.
    if (p.gkErr === undefined || now - (p.gkErrAt || 0) > 0.8) {
      p.gkErr = (Math.random() - 0.5) * 90;
      p.gkErrAt = now;
    }
    const gx = myGoal.x + (p.home ? 26 : -26);
    const gy = Math.max(myGoal.yTop + 20, Math.min(myGoal.yBot - 20, ball.y + p.gkErr));
    const ballSpeed = Math.hypot(ball.vx, ball.vy);
    const dBall = Math.hypot(ball.x - gx, ball.y - gy);
    if (!ball.owner && dBall < 200 && ballSpeed > 420) {
      moveToward(p, ball.x, ball.y, dt, 1.12); // dive
    } else if (!ball.owner && dBall < 130 && ballSpeed < 260) {
      moveToward(p, ball.x, ball.y, dt, 1.05);
    } else {
      moveToward(p, gx, gy, dt, 0.85);
    }
    clampToPitch(p, pitch);
    return;
  }

  if (ball.owner === p) {
    // I have it: dribble upfield, pass if pressed, shoot if in range.
    const goalDist = Math.hypot(oppGoal.x - p.x, oppGoal.yMid - p.y);
    const { bd } = nearestOpponent(ball, foes);
    const pressured = bd < 70;
    if (goalDist < 260 && (!pressured || Math.random() < 0.5)) {
      const bonus = meters.shaped ? 1.3 : 1;
      shootBall(ball, p, oppGoal, 640 * bonus, 300);
      p.hasBall = false;
      onEvent('shot', p);
      return;
    }
    if (pressured && p.passCd <= 0) {
      const t = bestPassTarget(p, mates, foes);
      if (t) {
        const dist = Math.hypot(t.x - p.x, t.y - p.y);
        passBall(ball, p, t, Math.max(320, Math.min(560, dist * 2.0)));
        p.hasBall = false;
        p.passCd = 0.8;
        if (ctx.match) { ctx.match._passTarget = t; ctx.match._passFrom = p; }
        onEvent('pass', p, t);
        return;
      }
    }
    // Dribble toward the opponent goal, steering around the nearest foe.
    let tx = oppGoal.x;
    let ty = oppGoal.yMid;
    const { best: foe } = nearestOpponent(ball, foes);
    if (foe && bd < 90) {
      tx = p.x + (p.home ? 120 : -120);
      ty = p.y + (foe.y > p.y ? -90 : 90);
    }
    moveToward(p, tx, ty, dt, 0.92);
    clampToPitch(p, pitch);
    return;
  }

  const carrier = ball.owner;
  if (carrier && carrier.home !== p.home) {
    // They have it: the nearest contains (holds 55px off, lunging on a timer),
    // the second contains goal-side. Nobody sprints into the carrier's face:
    // a pass must be possible, and pressure must be beatable.
    const foesNear = foes.filter((f) => f.role !== 'gk');
    const sorted = [...foesNear].sort((a, b) =>
      Math.hypot(ball.x - a.x, ball.y - a.y) - Math.hypot(ball.x - b.x, ball.y - b.y));
    const grace = now < (ctx.match.graceUntil || 0);
    const holdDist = grace ? 140 : 55;
    if (sorted[0] === p) {
      if (p.lungeUntil && now < p.lungeUntil) {
        moveToward(p, ball.x, ball.y, dt, 1.25); // lunging
      } else if (ballDist > holdDist) {
        moveToward(p, ball.x, ball.y, dt, 0.97);
      } else {
        // Jockey: shuffle sideways, stay goal-side of the ball.
        moveToward(p, ball.x, ball.y + (p.num % 2 ? -40 : 40), dt, 0.5);
        if (!grace && (p.nextLunge || 0) < now && ballDist < 90) {
          p.nextLunge = now + 1.6 + Math.random();
          p.lungeUntil = now + 0.35;
        }
      }
      // A tackle only lands from close in, and never off a kickoff.
      if (!grace && ballDist < 34) tryTackle(ball, p, carrier);
    } else if (sorted[1] === p) {
      if (ballDist > holdDist) moveToward(p, ball.x, ball.y, dt, 0.88);
      else moveToward(p, p.hx * 0.5 + ball.x * 0.5, p.hy * 0.5 + ball.y * 0.5, dt, 0.6);
    } else {
      const gx = p.hx * 0.6 + ball.x * 0.4;
      const gy = p.hy * 0.6 + ball.y * 0.4;
      moveToward(p, gx, gy, dt, 0.85);
    }
    clampToPitch(p, pitch);
    return;
  }

  if (carrier && carrier.home === p.home) {
    // My team has it: spread out, push up, offer a lane.
    const push = p.home ? 70 : -70;
    moveToward(p, p.hx + push, p.hy + (ball.y - p.hy) * 0.15, dt, 0.8);
    clampToPitch(p, pitch);
    return;
  }

  // Loose ball: the intended receiver runs to meet a pass in flight,
  // otherwise the nearest chases and the rest hold shape.
  if (ctx.match && ctx.match._passTarget === p && !ball.owner) {
    moveToward(p, ball.x + ball.vx * 0.3, ball.y + ball.vy * 0.3, dt, 1.0);
    clampToPitch(p, pitch);
    return;
  }
  const matesNear = mates.filter((m) => m.role !== 'gk');
  const sorted = [...matesNear].sort((a, b) =>
    Math.hypot(ball.x - a.x, ball.y - a.y) - Math.hypot(ball.x - b.x, ball.y - b.y));
  if (sorted[0] === p) {
    moveToward(p, ball.x, ball.y, dt, 1.0);
  } else {
    moveToward(p, p.hx, p.hy, dt, 0.7);
  }
  clampToPitch(p, pitch);
}
