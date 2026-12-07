// stamina.js — sprint drains stamina; completed passes build the SHAPE meter.
// A shaped move (3+ linked passes) supercharges the next shot: the game rewards
// shaping a move instead of chasing the ball.
export function makeMeters() {
  return {
    shape: 0,          // 0..100, builds on completed passes
    chain: 0,          // consecutive completed passes this move
    shaped: false,     // true once the chain reaches 3
    lastPassAt: 0,
  };
}

export function drainStamina(player, sprinting, dt) {
  if (sprinting) {
    player.stamina = Math.max(0, player.stamina - 26 * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + 11 * dt);
  }
}

// Speed factor from stamina: gassed players are slow and shoot soft.
export function staminaFactor(player) {
  return 0.62 + 0.38 * (player.stamina / 100);
}

export function noteCompletedPass(meters, now) {
  meters.chain += 1;
  meters.shape = Math.min(100, meters.shape + 26);
  meters.lastPassAt = now;
  if (meters.chain >= 3) meters.shaped = true;
}

export function noteTurnover(meters) {
  meters.chain = 0;
  meters.shape = Math.max(0, meters.shape - 40);
  meters.shaped = false;
}

export function spendShape(meters) {
  // A shaped shot spends the meter.
  const bonus = meters.shaped ? 1.35 : 1 + meters.shape / 400;
  meters.chain = 0;
  meters.shape = 0;
  meters.shaped = false;
  return bonus;
}
