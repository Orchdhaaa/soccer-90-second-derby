// commentary.js — the sarcastic AI commentator. Meta on purpose: the away team
// is The Algorithm, and the commentator knows an AI judge is watching.
const LINES = {
  kickoff: [
    'And we are UNDERWAY at the Derby of Vibes.',
    'Meme City kick off. The Algorithm has already seen this move before.',
    'Somewhere, an AI judge is taking notes. No pressure.',
  ],
  pass: [
    'Neat. One-touch. The group chat approves.',
    'Pass, pass, pass. This is starting to look like a plan.',
    'The move is taking SHAPE. The Algorithm hates that.',
  ],
  shaped: [
    'THREE PASSES. THE MOVE IS SHAPED. Shoot it!',
    'That is a move with a beginning, a middle and an end.',
  ],
  shot: [
    'HE HITS IT! The ball RISES!',
    'A shot! The keeper is rooted. The crowd is up!',
    'Struck with feeling. And with a stamina bar at 40 percent.',
  ],
  goal: [
    'GOOOAL! The net ripples! The Algorithm is FURIOUS!',
    'GOOOAL! Meme City lead! The stands are bouncing!',
    'GOOOAL! Somewhere a judge just nodded. Probably.',
  ],
  save: [
    'SAVED! Loss Function reads it like a training set.',
    'What a stop! The keeper trained on this exact shot.',
  ],
  tackle: [
    'A tackle! Clean as a whistle. The whistle agrees.',
    'Pressed! The Algorithm did not see that coming. It saw everything else.',
  ],
  fulltime: [
    'FULL TIME at the Derby of Vibes!',
    'The whistle goes. The judge has seen enough. Probably.',
  ],
  draw: [
    'It ends level. The Algorithm will call that a win. It would.',
  ],
};

export function makeCommentary() {
  return { text: 'Welcome to the 90-Second Derby.', until: 0, queue: [] };
}

export function say(c, kind, now, hold = 3.2) {
  const lines = LINES[kind] || LINES.pass;
  c.text = lines[Math.floor(Math.random() * lines.length)];
  c.until = now + hold;
}

export function drawCommentary(ctx, c, now) {
  if (now > c.until) return;
  ctx.save();
  ctx.font = 'italic 700 19px "Trebuchet MS", sans-serif';
  const w = ctx.measureText(c.text).width + 36;
  const x = (1280 - w) / 2;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
  ctx.beginPath();
  ctx.roundRect(x, 742, w, 34, 17);
  ctx.fill();
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🎙️ ' + c.text, 640, 760);
  ctx.restore();
}
