// Starlight Salvage — tuning constants. One clear job: every number the
// game balances on lives here, so tweaking difficulty never touches logic.
export const VIEW = { width: 1280, height: 800 };

export const SHIP = {
  radius: 18,
  accel: 1500,
  maxSpeed: 420,
  friction: 0.92,
  hullMax: 3,
  invulnSeconds: 1.6,
  harpoonRange: 300,
  harpoonSpeed: 900,
  harpoonCooldown: 0.28,
};

export const ORB = {
  radius: 11,
  basePoints: 10,
  comboWindowSeconds: 3.0,
  comboStep: 5,
  maxMultiplier: 5,
  spawnInterval: 0.9,
  driftMin: 24,
  driftMax: 70,
};

export const ASTEROID = {
  radiusMin: 16,
  radiusMax: 46,
  speedMin: 40,
  speedMax: 130,
  spawnInterval: 1.6,
  stormSpawnInterval: 0.45,
};

export const MINE = {
  radius: 14,
  fuseSeconds: 0.55,
  blastRadius: 95,
  spawnInterval: 7.0,
};

export const PICKUP = {
  radius: 14,
  shieldSpawnInterval: 18.0,
};

export const WAVE = {
  orbsPerWave: 8,
  stormWaveEvery: 5,
  stormDurationSeconds: 20,
};

export const SCORE = {
  mineDisarmPoints: 150,
  survivalPerSecond: 2,
  waveClearBonus: 100,
};

export const COLORS = {
  background: '#05060f',
  starDim: '#8fa3c8',
  starBright: '#e8f1ff',
  orbCore: '#ffe9a3',
  orbGlow: '#ffb347',
  orbRing: '#ffd76a',
  shipHull: '#cfe6ff',
  shipAccent: '#7ee7ff',
  shipGlow: '#38bdf8',
  asteroid: '#9a8f7a',
  asteroidDark: '#6b6152',
  mineCore: '#ff5470',
  mineGlow: '#ff2e63',
  shield: '#5ef2b6',
  text: '#eaf2ff',
  textDim: '#9fb2d8',
  danger: '#ff5470',
  combo: '#ffd76a',
};
