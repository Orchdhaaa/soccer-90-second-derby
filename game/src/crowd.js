// crowd.js — the stands: a wall of fans that bounces when the crowd is excited,
// plus goal confetti.
export function makeCrowd(pitch) {
  const fans = [];
  // Two stands: above and below the pitch.
  for (let i = 0; i < 340; i++) {
    const top = i % 2 === 0;
    fans.push({
      x: 60 + Math.random() * 1160,
      y: top ? 96 + Math.random() * 26 : 706 + Math.random() * 26,
      baseY: 0,
      hue: Math.random(),
      phase: Math.random() * Math.PI * 2,
      size: 5 + Math.random() * 4,
    });
  }
  for (const f of fans) f.baseY = f.y;
  return {
    fans,
    excitement: 0,   // 0 calm .. 1 roaring
    confetti: [],
  };
}

export function crowdCheer(crowd, power = 1) {
  crowd.excitement = Math.min(1, crowd.excitement + power);
  for (let i = 0; i < 90 * power; i++) {
    crowd.confetti.push({
      x: 200 + Math.random() * 880,
      y: 140 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 160,
      vy: 60 + Math.random() * 160,
      color: ['#facc15', '#e11d48', '#0ea5e9', '#f8fafc', '#a3e635'][i % 5],
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 8,
      life: 2.2,
    });
  }
}

export function stepCrowd(crowd, dt) {
  crowd.excitement = Math.max(0, crowd.excitement - dt * 0.25);
  for (const c of crowd.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 120 * dt;
    c.rot += c.vr * dt;
    c.life -= dt;
  }
  crowd.confetti = crowd.confetti.filter((c) => c.life > 0 && c.y < 800);
}

export function drawCrowd(ctx, crowd, time) {
  for (const f of crowd.fans) {
    const jump = crowd.excitement * Math.abs(Math.sin(time * 9 + f.phase)) * 14;
    const r = f.hue < 0.45 ? '#fca5a5' : f.hue < 0.7 ? '#7dd3fc' : f.hue < 0.85 ? '#fde68a' : '#f8fafc';
    ctx.fillStyle = r;
    ctx.beginPath();
    ctx.arc(f.x, f.baseY - jump, f.size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const c of crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.min(1, c.life);
    ctx.fillStyle = c.color;
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
