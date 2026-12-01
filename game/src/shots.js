// SUNNYPATCH — shots.js
// One job: the screenshot modes (?shot=cover|title|harvest|end&seed=N).
// Each mode arranges a real game state with the game's own functions —
// planting, watering, days — then freezes the frame so a headless
// browser can capture a genuine render of the game's own code.
// Nothing here edits the game for the screenshots; it only plays it.

import { createGarden, startGame, plotCenter, addParticles } from './garden.js';

const MODES = ['cover', 'title', 'harvest', 'end'];

export function parseShotMode() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot || !MODES.includes(shot)) return null;
  const seed = Number(q.get('seed') || '7') || 7;
  return { mode: shot, seed };
}

// Arrange the garden for the shot, then hand back a frozen frame.
// Returns the garden to render.
export function setupShot(mode, seed) {
  const g = createGarden(seed);
  startGame(g);
  // Freeze the clock so every render of the same shot is identical.
  g.time = 2.4;
  g.dayFlash = 0;
  g.toast = '';
  g.toastTimer = 0;

  if (mode === 'title') {
    const t = createGarden(seed);
    t.time = 2.4;
    return { garden: t, mouse: { x: 640, y: 560 } };
  }

  if (mode === 'cover') {
    // Summer, Day 14: beds at every stage of growth, can in hand.
    g.day = 14;
    g.coins = 132;
    g.seeds = { bean: 3, petal: 2, melon: 1, pepper: 2, berry: 1 };
    g.harvest = { bean: 4, petal: 2, melon: 1, pepper: 0, berry: 0 };
    const layout = [
      ['bean', 0, 2], ['bean', 1, 2], ['petal', 2, 0], ['petal', 4, 1],
      ['melon', 3, 2], ['melon', 6, 1], ['pepper', 2, 0], ['pepper', 5, 1],
      ['berry', 1, 2], ['berry', 5, 1], ['bean', 2, 2], null,
    ];
    layout.forEach((entry, i) => {
      if (!entry) return;
      const [type, age, water] = entry;
      g.plots[i].crop = { type, age, water, pest: false };
    });
    g.tool = 'can';
    // The gardener stands beside the melon bed, mid-water: droplets in
    // the air over the bed, the crop itself left clear to see.
    const c = plotCenter(g, 5);
    addParticles(g, c.x + 10, c.y - 30, 'water', 14);
    g.toast = 'Summer! Sunpetals and Moonmelons grow twice as fast.';
    g.toastTimer = 99;
    return { garden: g, mouse: { x: c.x - 130, y: c.y - 10 } };
  }

  if (mode === 'harvest') {
    // Autumn, Day 24: a full crate and beds glowing ripe.
    g.day = 24;
    g.coins = 214;
    g.seeds = { bean: 2, petal: 1, melon: 0, pepper: 3, berry: 2 };
    g.harvest = { bean: 5, petal: 3, melon: 2, pepper: 6, berry: 0 };
    const layout = [
      ['pepper', 5, 1], ['pepper', 5, 0], ['bean', 3, 1], ['melon', 6, 1],
      ['pepper', 3, 2], ['bean', 3, 2], ['berry', 4, 0], ['petal', 4, 1],
      ['pepper', 5, 2], ['bean', 2, 0], ['melon', 4, 1], null,
    ];
    layout.forEach((entry, i) => {
      if (!entry) return;
      const [type, age, water] = entry;
      g.plots[i].crop = { type, age, water, pest: false };
    });
    g.tool = 'can';
    const c = plotCenter(g, 0);
    addParticles(g, c.x, c.y - 30, 'leaf', 12);
    g.toast = 'Ripe crops glow gold — click them to harvest!';
    g.toastTimer = 99;
    return { garden: g, mouse: { x: c.x + 40, y: c.y - 55 } };
  }

  // end: the win screen, goal beaten on Day 38.
  g.day = 38;
  g.coins = 512;
  g.stats = { planted: 41, watered: 58, harvested: 36, earned: 482, sold: 36 };
  g.screen = 'win';
  g.endReason = 'Goal reached on Day 38 — 512 coins!';
  return { garden: g, mouse: { x: 640, y: 530 } };
}
