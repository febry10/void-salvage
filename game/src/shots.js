// Starlight Salvage — screenshot staging. One clear job: turn a
// ?shot=start|play|end|storm&seed=N query into a fixed, deterministic game
// state the camera can capture, with no further simulation after staging.
import { VIEW, WAVE } from './config.js';
import { createWorld, spawnAsteroid, spawnMine, spawnOrb, spawnShieldPickup, startGame, updateWorld } from './world.js';

// A scripted bot that plays like a decent pilot: chase the nearest orb and
// fire the harpoon at it. Used only to stage the "play" screenshot.
function botInput(world) {
  const ship = world.ship;
  let target = null;
  let best = Infinity;
  for (const orb of world.orbs) {
    const d = Math.hypot(orb.x - ship.x, orb.y - ship.y);
    if (d < best) { best = d; target = orb; }
  }
  const input = {
    up: false, down: false, left: false, right: false,
    fire: false, mouseX: ship.x, mouseY: ship.y, mouseDown: false, mouseActive: true,
  };
  if (!target) return input;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  input.mouseX = target.x;
  input.mouseY = target.y;
  if (Math.abs(dx) > 30) input[dx > 0 ? 'right' : 'left'] = true;
  if (Math.abs(dy) > 30) input[dy > 0 ? 'down' : 'up'] = true;
  input.fire = best < 320;
  return input;
}

function runFrames(world, frames) {
  for (let i = 0; i < frames; i++) {
    const input = botInput(world);
    updateWorld(world, input, { fire: input.fire, restart: false, start: false, mute: false }, 1 / 60);
    if (world.state === 'over') break;
  }
}

// After a scripted run, put the skiff back in a readable spot with a
// harpoon mid-flight toward the nearest orb, so the shot reads at a glance.
function frameShot(world) {
  const ship = world.ship;
  ship.x = 560;
  ship.y = 470;
  ship.vx = 0;
  ship.vy = 0;
  let target = null;
  let best = Infinity;
  for (const orb of world.orbs) {
    const d = Math.hypot(orb.x - ship.x, orb.y - ship.y);
    if (d < best) { best = d; target = orb; }
  }
  if (!target) {
    spawnOrb(world, true);
    target = world.orbs[world.orbs.length - 1];
    target.x = 780;
    target.y = 380;
    target.vx = 0;
    target.vy = 0;
  }
  const angle = Math.atan2(target.y - ship.y, target.x - ship.x);
  ship.angle = angle;
  const midX = ship.x + Math.cos(angle) * 140;
  const midY = ship.y + Math.sin(angle) * 140;
  world.harpoons = [{
    x: midX, y: midY,
    vx: Math.cos(angle) * 900, vy: Math.sin(angle) * 900,
    angle, traveled: 140, latched: null, state: 'fly',
  }];
  // One shield pickup at most, placed clear of the ship.
  world.pickups = world.pickups.slice(0, 1);
}

export function parseShot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
  return { shot, seed };
}

export function stageShot(shot, seed) {
  const world = createWorld(seed);
  if (shot === 'start') {
    world.state = 'title';
    world.best = 1240;
    for (let i = 0; i < 6; i++) spawnOrb(world, true);
    for (let i = 0; i < 4; i++) spawnAsteroid(world, true);
    spawnMine(world);
    // Let the title drift settle for a moment so the field looks alive.
    for (let i = 0; i < 90; i++) updateWorld(world, {}, { fire: false, restart: false, start: false, mute: false }, 1 / 60);
    return world;
  }
  if (shot === 'play') {
    startGame(world);
    runFrames(world, 420);
    // Guarantee a lively frame: a combo in progress and a harpoon flying.
    if (world.combo < 2) {
      world.combo = 6;
      world.comboTimer = 2.2;
      world.multiplier = 2;
    }
    if (world.orbs.length < 4) for (let i = 0; i < 3; i++) spawnOrb(world, true);
    if (world.asteroids.length < 4) for (let i = 0; i < 2; i++) spawnAsteroid(world, true);
    if (world.mines.length < 1) spawnMine(world);
    if (!world.ship.shield) spawnShieldPickup(world);
    frameShot(world);
    return world;
  }
  if (shot === 'end') {
    startGame(world);
    runFrames(world, 300);
    // Force the ending the camera needs: hull gone, final score shown.
    world.ship.hull = 0;
    world.score = Math.max(world.score, 1240);
    world.wave = Math.max(world.wave, 4);
    world.state = 'over';
    world.best = Math.max(world.best, world.score);
    world.combo = 0;
    world.comboTimer = 0;
    world.harpoons = [];
    world.pickups = [];
    for (let i = 0; i < 40; i++) updateWorld(world, {}, { fire: false, restart: false, start: false, mute: false }, 1 / 60);
    return world;
  }
  if (shot === 'storm') {
    startGame(world);
    world.wave = WAVE.stormWaveEvery;
    world.storm = true;
    world.stormTimer = 14;
    world.stormAnnounce = 0;
    world.score = 2680;
    world.combo = 9;
    world.comboTimer = 2.4;
    world.multiplier = 2;
    runFrames(world, 240);
    world.storm = true;
    world.stormTimer = 14;
    world.wave = WAVE.stormWaveEvery;
    for (let i = 0; i < 10; i++) spawnAsteroid(world, false);
    for (let i = 0; i < 2; i++) spawnMine(world);
    for (let i = 0; i < 3; i++) spawnOrb(world, true);
    frameShot(world);
    return world;
  }
  return world;
}

export function isShotMode() {
  return parseShot() !== null;
}

export { VIEW };
