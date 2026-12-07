// render.js — everything the eye sees: players, ball, scoreboard, meters, banners.
import { drawPitch, goalMouth } from './pitch.js';
import { drawCrowd } from './crowd.js';
import { drawCommentary } from './commentary.js';
import { HOME, AWAY } from './teams.js';

function fmtClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

export function drawScoreboard(ctx, match) {
  const { score, clock, phase } = match;
  ctx.save();
  // Bar.
  ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
  ctx.beginPath();
  ctx.roundRect(330, 12, 620, 64, 12);
  ctx.fill();
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Team names.
  ctx.font = '800 22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fda4af';
  ctx.fillText(HOME.name, 460, 34);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(AWAY.name, 820, 34);
  // Score.
  ctx.font = '900 34px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(score.home + '  —  ' + score.away, 640, 36);
  // Clock + phase.
  ctx.font = '700 17px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fde68a';
  const label = phase === 'fulltime' ? 'FULL TIME' : fmtClock(clock);
  ctx.fillText(label + '   ·   90-SECOND DERBY', 640, 62);
  ctx.restore();
}

function drawMeters(ctx, match, controlled) {
  const m = match.meters;
  ctx.save();
  ctx.textBaseline = 'middle';
  // Stamina bar (bottom-left).
  ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.beginPath();
  ctx.roundRect(24, 700, 260, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(controlled ? 'STAMINA · ' + controlled.name.toUpperCase() : 'STAMINA', 36, 714);
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(36, 726, 200, 10);
  const st = controlled ? controlled.stamina : 100;
  ctx.fillStyle = st > 45 ? '#4ade80' : st > 20 ? '#facc15' : '#ef4444';
  ctx.fillRect(36, 726, 200 * (st / 100), 10);
  // SHAPE meter (bottom-right).
  ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.beginPath();
  ctx.roundRect(996, 700, 260, 44, 8);
  ctx.fill();
  ctx.fillStyle = m.shaped ? '#facc15' : '#f8fafc';
  ctx.font = '800 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(m.shaped ? '★ MOVE SHAPED — SHOOT! ★' : 'SHAPE THE MOVE', 1008, 714);
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(1008, 726, 200, 10);
  ctx.fillStyle = m.shaped ? '#facc15' : '#38bdf8';
  ctx.fillRect(1008, 726, 200 * (m.shape / 100), 10);
  ctx.fillStyle = '#cbd5d1';
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.fillText('PASS CHAIN ×' + m.chain + '  (3 = shaped)', 1008, 738);
  ctx.restore();
}

function drawPlayer(ctx, p, controlled, time) {
  ctx.save();
  // Selection ring on the controlled player.
  if (p === controlled) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = p.team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#f5d0a9';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 4, 7, 0, Math.PI * 2);
  ctx.fill();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 7);
  // Facing tick.
  const fx = Math.cos(Math.atan2(p.vy, p.vx) || 0);
  const fy = Math.sin(Math.atan2(p.vy, p.vx) || 0);
  if (Math.hypot(p.vx, p.vy) > 10) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + fx * 20, p.y + fy * 20);
    ctx.stroke();
  }
  // Name tag for the controlled player.
  if (p === controlled) {
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.fillText(p.name.toUpperCase(), p.x, p.y - 32);
  }
  ctx.restore();
}

function drawBall(ctx, ball) {
  ctx.save();
  // Trail: the pass that travels, the shot that rises.
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    ctx.globalAlpha = (i / ball.trail.length) * 0.35;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(t.x, t.y - t.z * 0.45, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Shadow shrinks as the ball rises.
  const shScale = Math.max(0.35, 1 - ball.z / 220);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, 9 * shScale, 3.5 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z * 0.45;
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(ball.x, by, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Pentagon.
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(ball.x, by, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBanner(ctx, match, now) {
  if (match.bannerUntil < now) return;
  const t = match.bannerUntil - now;
  const alpha = Math.min(1, t * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '900 84px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#7f1d1d';
  ctx.strokeText(match.banner, 640, 330);
  ctx.fillStyle = '#facc15';
  ctx.fillText(match.banner, 640, 330);
  ctx.font = '800 24px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(match.bannerSub, 640, 392);
  ctx.restore();
}

function drawTitle(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = '900 64px "Trebuchet MS", sans-serif';
  ctx.fillText('MEME CITY FC', 640, 250);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('vs ALGORITHM UTD', 640, 322);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 28px "Trebuchet MS", sans-serif';
  ctx.fillText('THE 90-SECOND DERBY', 640, 380);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'italic 700 20px "Trebuchet MS", sans-serif';
  ctx.fillText('The away team is literally The Algorithm. The judge is watching. No pressure.', 640, 424);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 18px "Trebuchet MS", sans-serif';
  ctx.fillText('WASD move · SPACE pass · J / click shoot · SHIFT sprint · K tackle', 640, 480);
  ctx.fillText('Chain 3 passes to SHAPE the move — a shaped shot flies harder.', 640, 510);
  ctx.fillStyle = '#4ade80';
  ctx.font = '900 26px "Trebuchet MS", sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', 640, 570);
  ctx.restore();
}

function drawFullTime(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = '900 72px "Trebuchet MS", sans-serif';
  ctx.fillText('FULL TIME', 640, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 56px "Trebuchet MS", sans-serif';
  ctx.fillText('MEME CITY ' + match.score.home + ' — ' + match.score.away + ' ALGORITHM UTD', 640, 340);
  ctx.fillStyle = '#fde68a';
  ctx.font = '800 26px "Trebuchet MS", sans-serif';
  ctx.fillText(match.resultLine, 640, 410);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 19px "Trebuchet MS", sans-serif';
  ctx.fillText('Passes: ' + match.stats.passes + '   Shots: ' + match.stats.shots +
    '   Tackles: ' + match.stats.tackles + '   Best chain: ×' + match.stats.bestChain, 640, 470);
  ctx.fillStyle = '#4ade80';
  ctx.font = '900 24px "Trebuchet MS", sans-serif';
  ctx.fillText('PRESS R FOR A REMATCH', 640, 540);
  ctx.restore();
}

export function render(ctx, game) {
  const { match, ball, crowd, commentary, now } = game;
  ctx.clearRect(0, 0, 1280, 800);
  drawPitch(ctx, match.pitch, now);
  drawCrowd(ctx, crowd, now);
  // Goals sit on the pitch edge; draw the goal mouths again over players near them.
  void goalMouth;
  const all = [...match.home, ...match.away].sort((a, b) => a.y - b.y);
  for (const p of all) drawPlayer(ctx, p, match.controlled, now);
  drawBall(ctx, ball);
  drawScoreboard(ctx, match);
  drawMeters(ctx, match, match.controlled);
  drawCommentary(ctx, commentary, now);
  drawBanner(ctx, match, now);
  if (match.phase === 'title') drawTitle(ctx, match);
  if (match.phase === 'fulltime') drawFullTime(ctx, match);
}
