// pitch.js — pitch geometry and the painted pitch: stripes, lines, goals, stands.
export const PITCH = {
  x: 96, y: 132, w: 1088, h: 560,
  goalW: 34,          // goal mouth depth drawn outside the pitch
  goalH: 150,         // goal mouth height
};

export function goalMouth(pitch, side) {
  // side: 'left' (home goal) or 'right' (away goal). Returns {x, yTop, yBot}.
  const yTop = pitch.y + pitch.h / 2 - pitch.goalH / 2;
  return {
    x: side === 'left' ? pitch.x : pitch.x + pitch.w,
    yTop,
    yBot: yTop + pitch.goalH,
    yMid: yTop + pitch.goalH / 2,
  };
}

export function drawPitch(ctx, pitch, time) {
  const { x, y, w, h } = pitch;
  // Surround: dark green apron + stands.
  ctx.fillStyle = '#0d3b1e';
  ctx.fillRect(0, 0, 1280, 800);
  // Mowing stripes.
  const stripes = 11;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#15803d' : '#16a34a';
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  // Outer line.
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Boxes + penalty spots, both ends.
  for (const side of ['left', 'right']) {
    const bx = side === 'left' ? x : x + w - 150;
    ctx.strokeRect(bx, y + h / 2 - 130, 150, 260);
    const sx = side === 'left' ? x + 58 : x + w - 58;
    ctx.strokeRect(side === 'left' ? x : x + w - 58, y + h / 2 - 84, 58, 168);
    ctx.beginPath();
    ctx.arc(sx, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    const cx = side === 'left' ? x : x + w;
    const cyTop = y;
    const cyBot = y + h;
    ctx.beginPath();
    ctx.arc(cx, cyTop, 18, side === 'left' ? 0 : Math.PI / 2, side === 'left' ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cyBot, 18, side === 'left' ? -Math.PI / 2 : Math.PI, side === 'left' ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }
  drawGoals(ctx, pitch, time);
}

function drawGoals(ctx, pitch, time) {
  for (const side of ['left', 'right']) {
    const g = goalMouth(pitch, side);
    const gx = side === 'left' ? g.x - pitch.goalW : g.x;
    // Net.
    ctx.fillStyle = 'rgba(248,250,252,0.16)';
    ctx.fillRect(gx, g.yTop, pitch.goalW, pitch.goalH);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, g.yTop, pitch.goalW, pitch.goalH);
    // Net mesh.
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(248,250,252,0.55)';
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, g.yTop + (pitch.goalH / 5) * i);
      ctx.lineTo(gx + pitch.goalW, g.yTop + (pitch.goalH / 5) * i);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (pitch.goalW / 3) * i, g.yTop);
      ctx.lineTo(gx + (pitch.goalW / 3) * i, g.yBot);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#facc15';
    ctx.fillRect(g.x - 3, g.yTop - 4, 6, 8);
    ctx.fillRect(g.x - 3, g.yBot - 4, 6, 8);
  }
  void time;
}
