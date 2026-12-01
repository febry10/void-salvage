// Starlight Salvage — bootstrap and the frame loop. One clear job: own the
// canvas, the clock and the state machine; the world simulates, the renderer
// draws, the audio sings.
import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld, spawnAsteroid, spawnOrb, startGame, updateWorld } from './world.js';
import { render } from './render.js';
import { parseShot, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = createAudio();
const input = createInput(canvas);
const shot = parseShot();

let world;
let frozen = false;
if (shot) {
  world = stageShot(shot.shot, shot.seed);
  frozen = true;
} else {
  const storedBest = Number.parseInt(window.localStorage?.getItem('starlight-salvage-best') || '0', 10) || 0;
  world = createWorld((Date.now() % 2147483647) + 1);
  world.best = storedBest;
  // Ambient title field: orbs and asteroids drifting behind the title.
  for (let i = 0; i < 6; i++) spawnOrb(world, true);
  for (let i = 0; i < 4; i++) spawnAsteroid(world, true);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  const w = Math.floor(VIEW.width * scale);
  const h = Math.floor(VIEW.height * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - w) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - h) / 2)}px`;
  if (canvas.width !== VIEW.width) canvas.width = VIEW.width;
  if (canvas.height !== VIEW.height) canvas.height = VIEW.height;
}

function playEvents() {
  for (const event of world.events) {
    if (event === 'collect') audio.collect(world.combo);
    else if (event === 'harpoon') audio.harpoon();
    else if (event === 'hit') audio.hit();
    else if (event === 'explosion') audio.explosion();
    else if (event === 'shield') audio.shield();
    else if (event === 'wave') audio.wave();
    else if (event === 'storm') audio.storm();
    else if (event === 'gameOver') {
      audio.gameOver();
      try {
        window.localStorage?.setItem('starlight-salvage-best', String(world.best));
      } catch {
        // Best score is a nicety; a blocked store must never break play.
      }
    }
  }
  world.events.length = 0;
}

function announce() {
  if (!status) return;
  if (world.state === 'title') status.textContent = 'Starlight Salvage. Press Space or click to launch.';
  else if (world.state === 'play') status.textContent = `Score ${world.score}. Wave ${world.wave}. Hull ${world.ship.hull}.`;
  else status.textContent = `Game over. Final score ${world.score}. Press R to fly again.`;
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
let lastAnnounceBucket = -1;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) {
    const pressed = input.consumeFrame();
    if (pressed.mute) {
      const muted = audio.toggleMute();
      if (status) status.textContent = muted ? 'Sound muted.' : 'Sound on.';
    }
    if (world.state === 'title' && (pressed.start || pressed.fire)) {
      audio.unlock();
      audio.startMusic();
      startGame(world);
      announce();
    } else if (world.state === 'over' && (pressed.restart || pressed.start || pressed.fire)) {
      audio.unlock();
      startGame(world);
      announce();
    } else if (world.state === 'play' && pressed.restart) {
      startGame(world);
      announce();
    }
    if (input.mouseDown) audio.unlock();
    updateWorld(world, input, pressed, dt);
    playEvents();
    const bucket = Math.floor(now / 500);
    if (bucket !== lastAnnounceBucket) {
      lastAnnounceBucket = bucket;
      announce();
    }
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
