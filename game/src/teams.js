// teams.js — the two squads: kits, names, formations, player factory.
export const HOME = {
  name: 'MEME CITY',
  short: 'MEM',
  shirt: '#e11d48',
  shorts: '#ffffff',
  sock: '#e11d48',
  players: [
    { name: 'Vibe Keeper', num: 1, role: 'gk' },
    { name: 'Doge Back', num: 2, role: 'df' },
    { name: 'Captain Ratio', num: 8, role: 'mf' },
    { name: 'Siuuu Striker', num: 9, role: 'fw' },
    { name: 'Touch Grass', num: 10, role: 'fw' },
  ],
};

export const AWAY = {
  name: 'ALGORITHM UTD',
  short: 'ALG',
  shirt: '#0ea5e9',
  shorts: '#0f172a',
  sock: '#0ea5e9',
  players: [
    { name: 'Loss Function', num: 1, role: 'gk' },
    { name: 'Gradient Dan', num: 4, role: 'df' },
    { name: 'Overfit Ollie', num: 6, role: 'mf' },
    { name: 'Prompt Pete', num: 7, role: 'fw' },
    { name: 'Token Tim', num: 11, role: 'fw' },
  ],
};

// Formation spots as fractions of the pitch (0..1 across, 0..1 down),
// from the perspective of the team attacking to the right.
const SPOTS = {
  gk: [0.06, 0.5],
  df: [0.28, 0.5],
  mf: [0.48, 0.5],
  fw: [0.66, 0.32],
};
const FW_ALT_Y = 0.68;

export function makePlayer(team, def, index, pitch) {
  const spot = SPOTS[def.role];
  const y = def.role === 'fw' && index === 4 ? FW_ALT_Y : spot[1];
  const x = team === HOME ? spot[0] : 1 - spot[0];
  return {
    team,
    name: def.name,
    num: def.num,
    role: def.role,
    home: team === HOME,
    x: pitch.x + x * pitch.w,
    y: pitch.y + y * pitch.h,
    hx: pitch.x + x * pitch.w, // home position (formation anchor)
    hy: pitch.y + y * pitch.h,
    vx: 0,
    vy: 0,
    speed: def.role === 'fw' ? 178 : def.role === 'mf' ? 172 : 165,
    stamina: 100,
    hasBall: false,
    tackleCd: 0,
    passCd: 0,
    flash: 0,
  };
}

export function makeTeams(pitch) {
  const home = HOME.players.map((d, i) => makePlayer(HOME, d, i, pitch));
  const away = AWAY.players.map((d, i) => makePlayer(AWAY, d, i, pitch));
  return { home, away };
}
