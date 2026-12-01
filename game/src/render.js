// Starlight Salvage — rendering. One clear job: draw the world, the HUD and
// the screens on the canvas. It never changes game state.
import { COLORS, SHIP, VIEW } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStars(ctx, world) {
  for (const s of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(s.twinkle);
    ctx.globalAlpha = tw * s.depth;
    ctx.fillStyle = s.depth > 0.7 ? COLORS.starBright : COLORS.starDim;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  // A soft nebula wash: two big radial gradients, cheap and pretty.
  const neb1 = ctx.createRadialGradient(300, 180, 20, 300, 180, 420);
  neb1.addColorStop(0, 'rgba(56, 89, 199, 0.16)');
  neb1.addColorStop(1, 'rgba(56, 89, 199, 0)');
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const neb2 = ctx.createRadialGradient(1020, 640, 20, 1020, 640, 460);
  neb2.addColorStop(0, 'rgba(178, 80, 199, 0.12)');
  neb2.addColorStop(1, 'rgba(178, 80, 199, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawOrb(ctx, orb) {
  const glow = 0.75 + 0.25 * Math.sin(orb.pulse);
  const core = orb.kind === 'gold' ? COLORS.orbCore : '#bdf3ff';
  const halo = orb.kind === 'gold' ? COLORS.orbGlow : COLORS.shipGlow;
  const g = ctx.createRadialGradient(orb.x, orb.y, 1, orb.x, orb.y, orb.radius * 3.2);
  g.addColorStop(0, halo);
  g.addColorStop(0.35, halo + '55');
  g.addColorStop(1, halo + '00');
  ctx.globalAlpha = glow;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.orbRing;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
  ctx.stroke();
  // Four sparkle ticks.
  ctx.strokeStyle = core;
  ctx.lineWidth = 1.5;
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + orb.pulse * 0.4;
    ctx.beginPath();
    ctx.moveTo(orb.x + Math.cos(a) * (orb.radius + 3), orb.y + Math.sin(a) * (orb.radius + 3));
    ctx.lineTo(orb.x + Math.cos(a) * (orb.radius + 8), orb.y + Math.sin(a) * (orb.radius + 8));
    ctx.stroke();
  }
}

function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.beginPath();
  for (let i = 0; i < a.verts.length; i++) {
    const ang = (i / a.verts.length) * Math.PI * 2;
    const r = a.radius * a.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
    else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
  }
  ctx.closePath();
  ctx.fillStyle = a.shade > 0.5 ? COLORS.asteroid : COLORS.asteroidDark;
  ctx.fill();
  ctx.strokeStyle = '#c9bda6';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Crater dots for a rocky read at small sizes.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(-a.radius * 0.3, -a.radius * 0.2, a.radius * 0.22, 0, Math.PI * 2);
  ctx.arc(a.radius * 0.35, a.radius * 0.3, a.radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, m) {
  const armed = m.fuse >= 0;
  const blink = armed ? (Math.sin(m.blink * 2) > 0 ? 1 : 0.35) : 0.6 + 0.4 * Math.sin(m.blink);
  const g = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, m.radius * 2.6);
  g.addColorStop(0, `rgba(255, 46, 99, ${0.55 * blink})`);
  g.addColorStop(1, 'rgba(255, 46, 99, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.radius * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b1020';
  ctx.strokeStyle = COLORS.mineCore;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Spikes.
  ctx.strokeStyle = COLORS.mineCore;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(m.x + Math.cos(a) * m.radius, m.y + Math.sin(a) * m.radius);
    ctx.lineTo(m.x + Math.cos(a) * (m.radius + 7), m.y + Math.sin(a) * (m.radius + 7));
    ctx.stroke();
  }
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ff8fa8';
  ctx.beginPath();
  ctx.arc(m.x, m.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (armed) {
    ctx.fillStyle = '#ff8fa8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', m.x, m.y - m.radius - 8);
  }
}

function drawPickup(ctx, p) {
  const pulse = 1 + 0.15 * Math.sin(p.pulse);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = COLORS.shield;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = COLORS.shield;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.shield;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S', 0, 1);
  ctx.restore();
}

function drawShip(ctx, world) {
  const ship = world.ship;
  if (world.state === 'over') return;
  const blink = ship.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  if (blink) ctx.globalAlpha = 0.35;
  // Engine flame.
  if (ship.thrust > 0) {
    const flame = 16 + Math.random() * 10 * ship.thrust;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-14, 7);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-14, -7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath();
    ctx.moveTo(-14, 4);
    ctx.lineTo(-14 - flame * 0.55, 0);
    ctx.lineTo(-14, -4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.rotate(ship.angle);
  ctx.shadowColor = COLORS.shipGlow;
  ctx.shadowBlur = 16;
  // Salvage skiff: dart hull, claw arms, glowing core.
  ctx.fillStyle = COLORS.shipHull;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.shipAccent;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-8, -8);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  // Claw arms forward.
  ctx.strokeStyle = COLORS.shipAccent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.lineTo(26, -12);
  ctx.moveTo(16, 6);
  ctx.lineTo(26, 12);
  ctx.stroke();
  ctx.fillStyle = '#0b1020';
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.orbCore;
  ctx.beginPath();
  ctx.arc(6, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Shield ring.
  if (ship.shield) {
    ctx.strokeStyle = COLORS.shield;
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(world.time * 5);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, SHIP.radius + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawHarpoons(ctx, world) {
  for (const h of world.harpoons) {
    const ship = world.ship;
    ctx.strokeStyle = '#d9f6ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(h.x, h.y);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath();
    ctx.arc(h.x, h.y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Claw at the tip.
    ctx.strokeStyle = '#ffe9a3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(h.x, h.y);
    ctx.lineTo(h.x + Math.cos(h.angle + 2.4) * 9, h.y + Math.sin(h.angle + 2.4) * 9);
    ctx.moveTo(h.x, h.y);
    ctx.lineTo(h.x + Math.cos(h.angle - 2.4) * 9, h.y + Math.sin(h.angle - 2.4) * 9);
    ctx.stroke();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTexts(ctx, world) {
  ctx.textAlign = 'center';
  for (const t of world.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.font = `bold ${t.size}px system-ui, sans-serif`;
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -11, 0, -5);
  ctx.bezierCurveTo(5, -11, 9, -3, 0, 5);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#ff5470';
    ctx.shadowColor = '#ff5470';
    ctx.shadowBlur = 8;
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,84,112,0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHud(ctx, world) {
  // Top bar: a dim strip so the score stays readable over bright nebulae.
  ctx.fillStyle = 'rgba(5, 8, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, 64);

  // HULL — top-left corner.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('HULL', 24, 24);
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, 34 + i * 30, 44, 15, i < world.ship.hull);
  }
  if (world.ship.shield) {
    ctx.fillStyle = COLORS.shield;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('SHIELD', 128, 48);
  }

  // SCORE — top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW.width / 2, 22);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 52);

  // Combo meter under the score (only while playing).
  if (world.state === 'play' && world.combo > 1) {
    const w = 150;
    const frac = world.comboTimer / 3;
    ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
    roundRect(ctx, VIEW.width / 2 - w / 2, 58, w, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = COLORS.combo;
    roundRect(ctx, VIEW.width / 2 - w / 2, 58, w * Math.max(0, frac), 5, 2.5);
    ctx.fill();
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = COLORS.combo;
    ctx.fillText(`COMBO x${world.multiplier}  (${world.combo})`, VIEW.width / 2, 82);
  }

  // WAVE — top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('WAVE', VIEW.width - 24, 24);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText(String(world.wave), VIEW.width - 24, 52);

  // Best score, small, under the wave.
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`BEST ${Math.max(world.best, world.score)}`, VIEW.width - 24, 74);

  // Storm banner.
  if (world.stormAnnounce > 0 || world.storm) {
    const alpha = world.stormAnnounce > 0 ? Math.min(1, world.stormAnnounce) : 0.85;
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = COLORS.danger;
    ctx.fillText('⚠ DEBRIS STORM ⚠', VIEW.width / 2, 130);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.fillText(world.storm ? `STORM ENDS IN ${Math.ceil(world.stormTimer)}s — HOLD ON!` : 'BRACE FOR IMPACT', VIEW.width / 2, 154);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(3, 5, 14, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.shadowColor = COLORS.shipGlow;
  ctx.shadowBlur = 28;
  ctx.fillText('STARLIGHT', VIEW.width / 2, 250);
  ctx.fillText('SALVAGE', VIEW.width / 2, 322);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.orbRing;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('PILOT A SALVAGE SKIFF THROUGH A NEON DEBRIS FIELD', VIEW.width / 2, 362);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Harpoon glowing salvage orbs. Dodge asteroids. Disarm mines from a distance.', VIEW.width / 2, 398);
  ctx.fillText('Chain pickups for combos — every 5th wave a debris storm hits.', VIEW.width / 2, 424);

  // Control card.
  ctx.fillStyle = 'rgba(10, 16, 36, 0.8)';
  roundRect(ctx, VIEW.width / 2 - 300, 458, 600, 118, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 231, 255, 0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, VIEW.width / 2 - 300, 458, 600, 118, 14);
  ctx.stroke();
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS — fly      MOUSE — steer & aim', VIEW.width / 2, 492);
  ctx.fillText('SPACE / CLICK — fire harpoon      R — restart      M — mute', VIEW.width / 2, 522);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Gold orbs are worth triple. Mines pay +150 when disarmed — but explode up close.', VIEW.width / 2, 554);

  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.shipAccent;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS SPACE TO LAUNCH', VIEW.width / 2, 636);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.fillStyle = COLORS.combo;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE: ${world.best}`, VIEW.width / 2, 676);
  }
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('An original arcade game — no licensed names, art or music.', VIEW.width / 2, 760);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(10, 4, 10, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', VIEW.width / 2, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 352);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(String(world.score), VIEW.width / 2, 424);
  ctx.fillStyle = world.score >= world.best && world.score > 0 ? COLORS.combo : COLORS.textDim;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(
    world.score >= world.best && world.score > 0 ? '★ NEW BEST SCORE ★' : `BEST SCORE: ${world.best}`,
    VIEW.width / 2, 466,
  );
  ctx.fillStyle = COLORS.text;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`WAVE REACHED: ${world.wave}    ORBS SALVAGED: ${world.stats.collected}    MINES DISARMED: ${world.stats.disarmed}`, VIEW.width / 2, 512);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.shipAccent;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW.width / 2, 580);
  ctx.globalAlpha = 1;
}

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);
  drawStars(ctx, world);
  for (const orb of world.orbs) drawOrb(ctx, orb);
  for (const p of world.pickups) drawPickup(ctx, p);
  for (const m of world.mines) drawMine(ctx, m);
  for (const a of world.asteroids) drawAsteroid(ctx, a);
  drawHarpoons(ctx, world);
  drawShip(ctx, world);
  drawParticles(ctx, world);
  drawTexts(ctx, world);
  ctx.restore();

  // Damage flash.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 46, 99, ${world.flash * 0.5})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  // Storm vignette.
  if (world.storm) {
    const g = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 260, VIEW.width / 2, VIEW.height / 2, 720);
    g.addColorStop(0, 'rgba(255, 46, 99, 0)');
    g.addColorStop(1, 'rgba(255, 46, 99, 0.16)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  if (world.state === 'title') {
    drawHud(ctx, world);
    drawTitle(ctx, world);
  } else if (world.state === 'over') {
    drawHud(ctx, world);
    drawGameOver(ctx, world);
  } else {
    drawHud(ctx, world);
  }
}
