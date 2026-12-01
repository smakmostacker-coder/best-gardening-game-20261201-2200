// SUNNYPATCH — main.js
// One job: boot the game, run the fixed-timestep loop, and wire the
// sound effects to the actions input.js reports. In screenshot mode
// (?shot=...) the frame is arranged by shots.js and frozen.

import { VIEW } from './config.js';
import { createGarden } from './garden.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { parseShotMode, setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const audio = createAudio();
const input = createInput(canvas);
const shot = parseShotMode();

let garden;
let frozen = false;
if (shot) {
  const arranged = setupShot(shot.mode, shot.seed);
  garden = arranged.garden;
  input.mouseX = arranged.mouse.x;
  input.mouseY = arranged.mouse.y;
  frozen = true;
} else {
  garden = createGarden();
}
input.garden = garden;

input.onAction = (name) => {
  audio.unlock();
  switch (name) {
    case 'plant': audio.plant(); break;
    case 'water': audio.water(); break;
    case 'harvest': audio.harvest(); break;
    case 'shoo': audio.shoo(); break;
    case 'buy': audio.buy(); break;
    case 'coin': audio.coin(); break;
    case 'error': audio.error(); break;
    case 'dawn': audio.dawn(); break;
    case 'start': audio.dawn(); break;
    case 'select': audio.buy(); break;
    case 'mute': {
      const muted = audio.toggleMute();
      garden.toast = muted ? 'Sound off [M]' : 'Sound on [M]';
      garden.toastTimer = 1.5;
      break;
    }
    default: break;
  }
};

// Status line for screen readers, updated on the big moments.
const statusEl = document.getElementById('status');
function announce() {
  if (!statusEl) return;
  statusEl.textContent = garden.screen === 'title'
    ? 'SUNNYPATCH title screen. Press Enter to start planting.'
    : `Day ${garden.day} of 40. ${garden.coins} coins. ${garden.plots.filter((p) => p.crop).length} beds planted.`;
}

// Fixed timestep: 60 updates a second, render every frame.
let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;
let lastScreen = garden.screen;
let lastDay = garden.day;

function update(dt) {
  garden.time += dt;
  if (garden.toastTimer > 0) garden.toastTimer -= dt;
  if (garden.dayFlash > 0) garden.dayFlash -= dt;
  // Particles drift and fade.
  for (const p of garden.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.kind === 'water' ? 160 * dt : -30 * dt;
    p.life -= dt;
  }
  garden.particles = garden.particles.filter((p) => p.life > 0);
  // Season-change fanfare once, when the season flips.
  if (garden.seasonChanged) {
    garden.seasonChanged = false;
    audio.season();
  }
  if (garden.screen !== lastScreen || garden.day !== lastDay) {
    if (garden.screen === 'win') audio.win();
    if (garden.screen === 'over') audio.lose();
    announce();
    lastScreen = garden.screen;
    lastDay = garden.day;
  }
}

function frame(now) {
  const elapsed = Math.min(100, now - last);
  last = now;
  if (!frozen) {
    acc += elapsed;
    while (acc >= STEP) {
      update(STEP / 1000);
      acc -= STEP;
    }
  }
  render(ctx, garden, input);
  requestAnimationFrame(frame);
}

announce();
requestAnimationFrame(frame);

// Keep the canvas fitted to the window without changing its 1280x720
// internal resolution, so clicks map back to game coordinates exactly.
function fit() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fit);
fit();
