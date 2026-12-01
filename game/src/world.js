// Starlight Salvage — the world: entities, spawning, physics, collisions,
// waves, combos and the debris storm. One clear job: the whole simulation,
// with no drawing and no sound, so it can be stepped deterministically.
import { ASTEROID, MINE, ORB, PICKUP, SCORE, SHIP, VIEW, WAVE } from './config.js';
import { makeRng } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    state: 'title', // title | play | over
    time: 0,
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    wave: 1,
    orbsCollected: 0,
    storm: false,
    stormTimer: 0,
    stormAnnounce: 0,
    shake: 0,
    flash: 0,
    ship: null,
    orbs: [],
    asteroids: [],
    mines: [],
    pickups: [],
    harpoons: [],
    particles: [],
    texts: [],
    stars: [],
    orbTimer: 0,
    asteroidTimer: 0,
    mineTimer: 0,
    pickupTimer: 0,
    survivalAcc: 0,
    harpoonCooldown: 0,
    events: [],
    stats: { fired: 0, collected: 0, disarmed: 0, hits: 0 },
  };
  resetShip(world);
  buildStars(world);
  return world;
}

export function resetShip(world) {
  world.ship = {
    x: VIEW.width / 2,
    y: VIEW.height / 2 + 80,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    hull: SHIP.hullMax,
    shield: false,
    invuln: 0,
    thrust: 0,
  };
}

export function startGame(world) {
  world.state = 'play';
  world.time = 0;
  world.score = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.wave = 1;
  world.orbsCollected = 0;
  world.storm = false;
  world.stormTimer = 0;
  world.stormAnnounce = 0;
  world.orbs = [];
  world.asteroids = [];
  world.mines = [];
  world.pickups = [];
  world.harpoons = [];
  world.particles = [];
  world.texts = [];
  world.orbTimer = 0;
  world.asteroidTimer = 0;
  world.mineTimer = 0;
  world.pickupTimer = 0;
  world.survivalAcc = 0;
  world.harpoonCooldown = 0;
  world.stats = { fired: 0, collected: 0, disarmed: 0, hits: 0 };
  resetShip(world);
  // Spawn protection: brief invulnerability plus a clear bubble around the
  // skiff, so a drifting asteroid can never kill a run in its first second.
  world.ship.invuln = 2.0;
  world.asteroids = world.asteroids.filter(
    (a) => Math.hypot(a.x - world.ship.x, a.y - world.ship.y) > 160,
  );
  for (let i = 0; i < 5; i++) spawnOrb(world, true);
  for (let i = 0; i < 3; i++) spawnAsteroid(world, true);
}

function buildStars(world) {
  world.stars = [];
  for (let i = 0; i < 150; i++) {
    world.stars.push({
      x: world.rng.range(0, VIEW.width),
      y: world.rng.range(0, VIEW.height),
      depth: world.rng.range(0.15, 1),
      size: world.rng.range(0.6, 2.2),
      twinkle: world.rng.range(0, Math.PI * 2),
    });
  }
}

function edgePoint(world, margin) {
  const side = world.rng.int(0, 3);
  if (side === 0) return { x: world.rng.range(0, VIEW.width), y: -margin };
  if (side === 1) return { x: VIEW.width + margin, y: world.rng.range(0, VIEW.height) };
  if (side === 2) return { x: world.rng.range(0, VIEW.width), y: VIEW.height + margin };
  return { x: -margin, y: world.rng.range(0, VIEW.height) };
}

export function spawnOrb(world, anywhere) {
  const p = anywhere
    ? { x: world.rng.range(60, VIEW.width - 60), y: world.rng.range(120, VIEW.height - 60) }
    : edgePoint(world, 20);
  const angle = Math.atan2(VIEW.height / 2 - p.y, VIEW.width / 2 - p.x) + world.rng.range(-0.6, 0.6);
  const speed = world.rng.range(ORB.driftMin, ORB.driftMax);
  world.orbs.push({
    x: p.x, y: p.y,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius: ORB.radius,
    pulse: world.rng.range(0, Math.PI * 2),
    kind: world.rng.next() < 0.18 ? 'gold' : 'cyan',
  });
}

export function spawnAsteroid(world, anywhere) {
  const p = anywhere
    ? { x: world.rng.range(80, VIEW.width - 80), y: world.rng.range(140, VIEW.height - 80) }
    : edgePoint(world, 50);
  const angle = Math.atan2(VIEW.height / 2 - p.y, VIEW.width / 2 - p.x) + world.rng.range(-0.9, 0.9);
  const speed = world.rng.range(ASTEROID.speedMin, ASTEROID.speedMax) * (1 + world.wave * 0.05);
  const radius = world.rng.range(ASTEROID.radiusMin, ASTEROID.radiusMax);
  world.asteroids.push({
    x: p.x, y: p.y,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius,
    rot: world.rng.angle(),
    spin: world.rng.range(-1.2, 1.2),
    verts: Array.from({ length: 9 }, () => world.rng.range(0.72, 1.18)),
    shade: world.rng.next(),
  });
}

export function spawnMine(world) {
  const p = edgePoint(world, 30);
  const angle = Math.atan2(VIEW.height / 2 - p.y, VIEW.width / 2 - p.x);
  const speed = world.rng.range(18, 42);
  world.mines.push({
    x: p.x, y: p.y,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius: MINE.radius,
    fuse: -1,
    blink: world.rng.range(0, Math.PI * 2),
  });
}

export function spawnShieldPickup(world) {
  world.pickups.push({
    x: world.rng.range(80, VIEW.width - 80),
    y: world.rng.range(140, VIEW.height - 80),
    radius: PICKUP.radius,
    pulse: 0,
    kind: 'shield',
  });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng.angle();
    const s = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: world.rng.range(0.35, 0.9),
      maxLife: 0.9,
      size: world.rng.range(1.5, 4),
      color,
    });
  }
}

function addText(world, x, y, text, color, size) {
  world.texts.push({ x, y, text, color, size: size || 18, life: 1.1, maxLife: 1.1 });
}

function fireHarpoon(world, input) {
  const ship = world.ship;
  const aimX = input.mouseActive ? input.mouseX : ship.x + Math.cos(ship.angle) * 100;
  const aimY = input.mouseActive ? input.mouseY : ship.y + Math.sin(ship.angle) * 100;
  const angle = Math.atan2(aimY - ship.y, aimX - ship.x);
  ship.angle = angle;
  world.harpoons.push({
    x: ship.x + Math.cos(angle) * 22,
    y: ship.y + Math.sin(angle) * 22,
    vx: Math.cos(angle) * SHIP.harpoonSpeed,
    vy: Math.sin(angle) * SHIP.harpoonSpeed,
    angle,
    traveled: 0,
    latched: null,
    state: 'fly',
  });
  world.stats.fired++;
  world.events.push('harpoon');
}

function damageShip(world, x, y) {
  const ship = world.ship;
  if (ship.invuln > 0 || world.state !== 'play') return;
  if (ship.shield) {
    ship.shield = false;
    ship.invuln = SHIP.invulnSeconds;
    world.shake = 10;
    burst(world, ship.x, ship.y, '#5ef2b6', 18, 220);
    addText(world, ship.x, ship.y - 34, 'SHIELD DOWN', '#5ef2b6', 16);
    world.events.push('shieldBreak');
    return;
  }
  ship.hull -= 1;
  world.stats.hits++;
  world.shake = 16;
  world.flash = 0.35;
  ship.invuln = SHIP.invulnSeconds;
  world.combo = 0;
  world.multiplier = 1;
  world.comboTimer = 0;
  burst(world, ship.x, ship.y, '#ff5470', 26, 300);
  addText(world, ship.x, ship.y - 34, 'HULL HIT!', '#ff5470', 20);
  world.events.push('hit');
  if (ship.hull <= 0) {
    world.state = 'over';
    world.best = Math.max(world.best, world.score);
    world.harpoons = [];
    burst(world, ship.x, ship.y, '#7ee7ff', 60, 420);
    burst(world, ship.x, ship.y, '#ffb347', 40, 320);
    world.events.push('gameOver');
  }
}

function collectOrb(world, orb) {
  world.combo += 1;
  world.comboTimer = ORB.comboWindowSeconds;
  world.multiplier = Math.min(ORB.maxMultiplier, 1 + Math.floor(world.combo / ORB.comboStep));
  const points = ORB.basePoints * world.multiplier * (orb.kind === 'gold' ? 3 : 1);
  world.score += points;
  world.orbsCollected += 1;
  world.stats.collected++;
  burst(world, orb.x, orb.y, orb.kind === 'gold' ? '#ffd76a' : '#7ee7ff', 12, 160);
  addText(world, orb.x, orb.y - 16, `+${points}`, orb.kind === 'gold' ? '#ffd76a' : '#eaf2ff', world.multiplier > 1 ? 20 : 16);
  world.events.push('collect');
  const newWave = 1 + Math.floor(world.orbsCollected / WAVE.orbsPerWave);
  if (newWave > world.wave) {
    world.wave = newWave;
    world.score += SCORE.waveClearBonus;
    addText(world, VIEW.width / 2, VIEW.height / 2 - 60, `WAVE ${world.wave}`, '#eaf2ff', 34);
    world.events.push('wave');
    if (world.wave % WAVE.stormWaveEvery === 0) {
      world.storm = true;
      world.stormTimer = WAVE.stormDurationSeconds;
      world.stormAnnounce = 2.2;
      world.events.push('storm');
    }
  }
}

function updateHarpoons(world, dt) {
  for (const h of world.harpoons) {
    if (h.state === 'reel' && h.latched) {
      const orb = h.latched;
      const dx = world.ship.x - orb.x;
      const dy = world.ship.y - orb.y;
      const d = Math.hypot(dx, dy) || 1;
      const pull = 640;
      orb.vx += (dx / d) * pull * dt;
      orb.vy += (dy / d) * pull * dt;
      h.x = orb.x;
      h.y = orb.y;
      if (d < 30) {
        collectOrb(world, orb);
        world.orbs.splice(world.orbs.indexOf(orb), 1);
        h.state = 'done';
      }
      continue;
    }
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    h.traveled += SHIP.harpoonSpeed * dt;
    // Latch the nearest orb the tip passes close to.
    let bestOrb = null;
    let bestD = 34;
    for (const orb of world.orbs) {
      const d = Math.hypot(orb.x - h.x, orb.y - h.y);
      if (d < bestD) { bestD = d; bestOrb = orb; }
    }
    if (bestOrb) {
      h.state = 'reel';
      h.latched = bestOrb;
      continue;
    }
    // A harpoon tip disarms a mine from a safe distance: risk pays.
    for (let i = world.mines.length - 1; i >= 0; i--) {
      const mine = world.mines[i];
      if (Math.hypot(mine.x - h.x, mine.y - h.y) < mine.radius + 12) {
        world.mines.splice(i, 1);
        world.score += SCORE.mineDisarmPoints;
        world.stats.disarmed++;
        burst(world, mine.x, mine.y, '#5ef2b6', 16, 200);
        addText(world, mine.x, mine.y - 18, `+${SCORE.mineDisarmPoints} DISARMED`, '#5ef2b6', 16);
        world.events.push('disarm');
        h.state = 'done';
        break;
      }
    }
    if (h.state !== 'fly') continue;
    if (h.traveled > SHIP.harpoonRange || h.x < -20 || h.x > VIEW.width + 20 || h.y < -20 || h.y > VIEW.height + 20) {
      h.state = 'done';
    }
  }
  world.harpoons = world.harpoons.filter((h) => h.state !== 'done');
}

function updateShip(world, input, pressed, dt) {
  const ship = world.ship;
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    ax /= len;
    ay /= len;
    ship.vx += ax * SHIP.accel * dt;
    ship.vy += ay * SHIP.accel * dt;
    ship.thrust = 1;
    const targetAngle = Math.atan2(ay, ax);
    ship.angle = turnToward(ship.angle, targetAngle, dt * 10);
  } else if (input.mouseActive) {
    // Mouse steering: the skiff chases the pointer when no key is held.
    const dx = input.mouseX - ship.x;
    const dy = input.mouseY - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 26) {
      ship.vx += (dx / d) * SHIP.accel * 0.75 * dt;
      ship.vy += (dy / d) * SHIP.accel * 0.75 * dt;
      ship.thrust = 0.7;
      ship.angle = turnToward(ship.angle, Math.atan2(dy, dx), dt * 8);
    } else {
      ship.thrust = 0;
    }
  } else {
    ship.thrust = 0;
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.vx *= Math.pow(SHIP.friction, dt * 60);
  ship.vy *= Math.pow(SHIP.friction, dt * 60);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(24, Math.min(VIEW.width - 24, ship.x));
  ship.y = Math.max(100, Math.min(VIEW.height - 24, ship.y));
  if (ship.invuln > 0) ship.invuln -= dt;
  world.harpoonCooldown -= dt;
  if ((pressed.fire || input.mouseDown) && world.harpoonCooldown <= 0) {
    world.harpoonCooldown = SHIP.harpoonCooldown;
    fireHarpoon(world, input);
  }
}

function turnToward(angle, target, maxStep) {
  let diff = target - angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) <= maxStep) return target;
  return angle + Math.sign(diff) * maxStep;
}

function wrapDrift(e, margin) {
  if (e.x < -margin) e.x = VIEW.width + margin;
  if (e.x > VIEW.width + margin) e.x = -margin;
  if (e.y < -margin) e.y = VIEW.height + margin;
  if (e.y > VIEW.height + margin) e.y = -margin;
}

export function updateWorld(world, input, pressed, dt) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.6);
  if (world.stormAnnounce > 0) world.stormAnnounce -= dt;
  for (const s of world.stars) s.twinkle += dt * 2;

  if (world.state === 'title') {
    // Ambient drift behind the title screen.
    for (const orb of world.orbs) {
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      orb.pulse += dt * 3;
      wrapDrift(orb, 30);
    }
    for (const a of world.asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.spin * dt;
      wrapDrift(a, 60);
    }
    if (world.orbs.length < 6 && world.rng.next() < dt * 0.5) spawnOrb(world, true);
    return;
  }
  if (world.state === 'over') {
    for (const p of world.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    world.particles = world.particles.filter((p) => p.life > 0);
    for (const t of world.texts) { t.y -= 24 * dt; t.life -= dt; }
    world.texts = world.texts.filter((t) => t.life > 0);
    return;
  }

  // --- play ---
  updateShip(world, input, pressed, dt);

  // Spawning.
  world.orbTimer -= dt;
  if (world.orbTimer <= 0) {
    world.orbTimer = ORB.spawnInterval * world.rng.range(0.7, 1.3);
    spawnOrb(world, false);
  }
  world.asteroidTimer -= dt;
  const asteroidInterval = world.storm ? ASTEROID.stormSpawnInterval : ASTEROID.spawnInterval;
  if (world.asteroidTimer <= 0) {
    world.asteroidTimer = asteroidInterval * world.rng.range(0.75, 1.25);
    spawnAsteroid(world, false);
    if (world.storm && world.rng.next() < 0.5) spawnAsteroid(world, false);
  }
  world.mineTimer -= dt;
  if (world.mineTimer <= 0) {
    world.mineTimer = MINE.spawnInterval * world.rng.range(0.8, 1.4);
    spawnMine(world);
  }
  world.pickupTimer -= dt;
  if (world.pickupTimer <= 0) {
    world.pickupTimer = PICKUP.shieldSpawnInterval;
    if (!world.ship.shield) spawnShieldPickup(world);
  }

  // Storm clock.
  if (world.storm) {
    world.stormTimer -= dt;
    if (world.stormTimer <= 0) {
      world.storm = false;
      world.score += SCORE.waveClearBonus;
      addText(world, VIEW.width / 2, VIEW.height / 2 - 60, 'STORM SURVIVED!', '#5ef2b6', 30);
    }
  }

  // Combo decay.
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }

  // Survival trickle.
  world.survivalAcc += dt;
  if (world.survivalAcc >= 1) {
    world.survivalAcc -= 1;
    world.score += SCORE.survivalPerSecond;
  }

  // Orbs drift and get vacuumed in close.
  for (let i = world.orbs.length - 1; i >= 0; i--) {
    const orb = world.orbs[i];
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    orb.pulse += dt * 3;
    const dShip = Math.hypot(orb.x - world.ship.x, orb.y - world.ship.y);
    if (dShip < 90) {
      const pull = 500 * (1 - dShip / 90);
      orb.vx += ((world.ship.x - orb.x) / (dShip || 1)) * pull * dt;
      orb.vy += ((world.ship.y - orb.y) / (dShip || 1)) * pull * dt;
    }
    if (dShip < SHIP.radius + orb.radius + 2) {
      collectOrb(world, orb);
      world.orbs.splice(i, 1);
      continue;
    }
    if (orb.x < -40 || orb.x > VIEW.width + 40 || orb.y < -40 || orb.y > VIEW.height + 40) {
      world.orbs.splice(i, 1);
    }
  }

  // Asteroids drift, spin and hurt.
  for (let i = world.asteroids.length - 1; i >= 0; i--) {
    const a = world.asteroids[i];
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    const dShip = Math.hypot(a.x - world.ship.x, a.y - world.ship.y);
    if (dShip < a.radius + SHIP.radius - 4) {
      damageShip(world, a.x, a.y);
      burst(world, a.x, a.y, '#9a8f7a', 14, 220);
      world.asteroids.splice(i, 1);
      continue;
    }
    if (a.x < -80 || a.x > VIEW.width + 80 || a.y < -80 || a.y > VIEW.height + 80) {
      world.asteroids.splice(i, 1);
    }
  }

  // Mines arm, fuse and blast.
  for (let i = world.mines.length - 1; i >= 0; i--) {
    const m = world.mines[i];
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.blink += dt * 6;
    const dShip = Math.hypot(m.x - world.ship.x, m.y - world.ship.y);
    if (m.fuse < 0 && dShip < 78) {
      m.fuse = MINE.fuseSeconds;
      world.events.push('mineArmed');
    }
    if (m.fuse >= 0) {
      m.fuse -= dt;
      if (m.fuse <= 0) {
        burst(world, m.x, m.y, '#ff2e63', 34, 380);
        world.shake = Math.max(world.shake, 12);
        world.events.push('explosion');
        if (dShip < MINE.blastRadius) damageShip(world, m.x, m.y);
        world.mines.splice(i, 1);
        continue;
      }
    }
    if (m.x < -60 || m.x > VIEW.width + 60 || m.y < -60 || m.y > VIEW.height + 60) {
      world.mines.splice(i, 1);
    }
  }

  // Shield pickups.
  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const p = world.pickups[i];
    p.pulse += dt * 4;
    if (Math.hypot(p.x - world.ship.x, p.y - world.ship.y) < SHIP.radius + p.radius + 4) {
      world.ship.shield = true;
      burst(world, p.x, p.y, '#5ef2b6', 18, 200);
      addText(world, p.x, p.y - 18, 'SHIELD UP', '#5ef2b6', 16);
      world.events.push('shield');
      world.pickups.splice(i, 1);
    }
  }

  updateHarpoons(world, dt);

  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const t of world.texts) {
    t.y -= 26 * dt;
    t.life -= dt;
  }
  world.texts = world.texts.filter((t) => t.life > 0);
}
