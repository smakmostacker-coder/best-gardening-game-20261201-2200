// SUNNYPATCH — garden.js
// One job: the game state and its rules — planting, watering, harvest,
// the day cycle, seasons, the shop and the win/lose conditions.
// Rendering lives in render.js; this file only decides what happens.

import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, GOAL_COINS, PLOT_COLS, PLOT_ROWS,
  PLOT_W, PLOT_H, PLOT_GAP_X, PLOT_GAP_Y, GARDEN_X, GARDEN_Y,
  RAIN_CHANCE, PEST_CHANCE, START_COINS, START_SEEDS, TOTAL_DAYS,
  WATER_MAX, SEASONS, TOAST_SECONDS,
} from './config.js';
import { isMature, sellValue } from './crops.js';
import { makeRng, randInt } from './random.js';

export function seasonOfDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function createGarden(seed = 20261202) {
  const plots = [];
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i++) {
    plots.push({ crop: null });
  }
  return {
    screen: 'title', // title | play | win | over
    paused: false,
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROP_ORDER.map((id) => [id, 0])),
    plots,
    tool: 'can', // 'can' or a crop id
    time: 0, // seconds since the run started, drives sway and particles
    rng: makeRng(seed),
    toast: '',
    toastTimer: 0,
    dayFlash: 0, // seconds left of the "Day N" banner
    rainToday: false,
    particles: [],
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0 },
    endReason: '',
  };
}

export function startGame(g) {
  const fresh = createGarden(20261202 + Math.floor(Math.random() * 100000));
  Object.assign(g, fresh);
  g.screen = 'play';
  say(g, 'Welcome to Sunnypatch! Plant seeds, water them, harvest, sell.');
}

export function seasonIdx(g) {
  return seasonOfDay(g.day);
}

export function say(g, text) {
  g.toast = text;
  g.toastTimer = TOAST_SECONDS;
}

export function addParticles(g, x, y, kind, n = 10) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, kind,
      vx: (g.rng() - 0.5) * 90,
      vy: kind === 'water' ? 60 + g.rng() * 90 : -40 - g.rng() * 60,
      life: 0.5 + g.rng() * 0.4,
      max: 0.9,
      size: 2 + g.rng() * 3,
    });
  }
}

// ---- actions ---------------------------------------------------------

export function selectTool(g, tool) {
  if (g.screen !== 'play' || g.paused) return;
  g.tool = tool;
}

export function plantAt(g, plotIdx) {
  if (g.screen !== 'play' || g.paused) return false;
  const plot = g.plots[plotIdx];
  if (!plot || plot.crop) return false;
  const type = g.tool;
  if (type === 'can' || !CROPS[type]) return false;
  if ((g.seeds[type] ?? 0) <= 0) {
    say(g, `No ${CROPS[type].name} seeds left — buy more in the seed pouch.`);
    return 'error';
  }
  g.seeds[type]--;
  plot.crop = { type, age: 0, water: 0, pest: false };
  g.stats.planted++;
  addParticles(g, plotCenter(g, plotIdx).x, plotCenter(g, plotIdx).y - 8, 'soil', 8);
  return true;
}

export function waterAt(g, plotIdx) {
  if (g.screen !== 'play' || g.paused) return false;
  const plot = g.plots[plotIdx];
  if (!plot || !plot.crop) return false;
  if (plot.crop.water >= WATER_MAX) {
    say(g, 'That bed is already soaked.');
    return 'error';
  }
  plot.crop.water = WATER_MAX;
  g.stats.watered++;
  const c = plotCenter(g, plotIdx);
  addParticles(g, c.x, c.y - 20, 'water', 16);
  return true;
}

export function harvestAt(g, plotIdx) {
  if (g.screen !== 'play' || g.paused) return false;
  const plot = g.plots[plotIdx];
  if (!plot || !plot.crop || !isMature(plot.crop)) return false;
  const type = plot.crop.type;
  g.harvest[type]++;
  plot.crop = null;
  g.stats.harvested++;
  const c = plotCenter(g, plotIdx);
  addParticles(g, c.x, c.y - 24, 'leaf', 14);
  return true;
}

export function shooPest(g, plotIdx) {
  if (g.screen !== 'play' || g.paused) return false;
  const plot = g.plots[plotIdx];
  if (!plot || !plot.crop || !plot.crop.pest) return false;
  plot.crop.pest = false;
  const c = plotCenter(g, plotIdx);
  addParticles(g, c.x, c.y - 20, 'leaf', 10);
  say(g, 'Aphids shooed! That crop can grow again.');
  return true;
}

export function buySeed(g, type) {
  if (g.screen !== 'play' || g.paused) return false;
  const def = CROPS[type];
  if (!def) return false;
  if (g.coins < def.seedPrice) {
    say(g, `Not enough coins for ${def.name} seeds (${def.seedPrice}c). Sell a harvest first.`);
    return 'error';
  }
  g.coins -= def.seedPrice;
  g.seeds[type]++;
  return true;
}

export function sellAll(g) {
  if (g.screen !== 'play' || g.paused) return 0;
  let total = 0;
  let count = 0;
  for (const type of CROP_ORDER) {
    const n = g.harvest[type];
    if (n > 0) {
      const value = sellValue(type, seasonIdx(g)) * n;
      total += value;
      count += n;
      g.harvest[type] = 0;
    }
  }
  if (count === 0) {
    say(g, 'The harvest crate is empty — pick something ripe first.');
    return 'error';
  }
  g.coins += total;
  g.stats.earned += total;
  g.stats.sold += count;
  say(g, `Sold ${count} crop${count > 1 ? 's' : ''} for ${total} coins!`);
  checkWin(g);
  return total;
}

// What one plot does when the player clicks it: the context action.
// Mature crop -> harvest; pest -> shoo; empty bed + seed tool -> plant;
// planted bed + can -> water. Returns 'ok' | 'error' | false.
export function clickPlot(g, plotIdx) {
  if (g.screen !== 'play' || g.paused) return false;
  const plot = g.plots[plotIdx];
  if (!plot) return false;
  if (plot.crop && plot.crop.pest) return shooPest(g, plotIdx);
  if (plot.crop && isMature(plot.crop)) return harvestAt(g, plotIdx);
  if (!plot.crop) return plantAt(g, plotIdx);
  if (g.tool === 'can') return waterAt(g, plotIdx);
  // A seed tool on an occupied bed: switch to the can instead of failing.
  if (plot.crop.water < WATER_MAX) return waterAt(g, plotIdx);
  say(g, 'That bed is already watered and growing.');
  return 'error';
}

// ---- the day cycle ---------------------------------------------------

export function endDay(g) {
  if (g.screen !== 'play' || g.paused) return;
  const s = seasonIdx(g);
  // Growth: a bed grows while it holds water. Favourite season doubles
  // growth; a hated season stops it cold. Pests stop it too.
  for (const plot of g.plots) {
    const crop = plot.crop;
    if (!crop) continue;
    if (crop.water > 0 && !crop.pest) {
      const def = CROPS[crop.type];
      const rate = def.favourite === s ? 2 : def.hated === s ? 0 : 1;
      crop.age = Math.min(def.growDays, crop.age + rate);
    }
    crop.water = Math.max(0, crop.water - 1);
  }
  g.day++;
  g.dayFlash = 1.6;
  if (g.day > TOTAL_DAYS) {
    endSeason(g);
    return;
  }
  const newSeason = seasonIdx(g);
  if (newSeason !== s) {
    say(g, `${SEASONS[newSeason].name} has arrived! Favourites: ${CROP_ORDER.filter((t) => CROPS[t].favourite === newSeason).map((t) => CROPS[t].name).join(', ')}.`);
    g.seasonChanged = true;
  }
  // Overnight weather and pests, rolled on the seeded RNG.
  g.rainToday = g.rng() < RAIN_CHANCE;
  if (g.rainToday) {
    for (const plot of g.plots) if (plot.crop) plot.crop.water = WATER_MAX;
    say(g, 'Rain overnight! Every bed is watered for free.');
  } else if (g.rng() < PEST_CHANCE) {
    const planted = g.plots.map((p, i) => (p.crop && !p.crop.pest ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0) {
      const victim = planted[randInt(g.rng, 0, planted.length - 1)];
      g.plots[victim].crop.pest = true;
      say(g, `Aphids on the ${CROPS[g.plots[victim].crop.type].name}! Click the bed to shoo them.`);
    }
  }
  checkWin(g);
}

function endSeason(g) {
  if (g.coins >= GOAL_COINS) {
    g.screen = 'win';
    g.endReason = `You finished the year with ${g.coins} coins.`;
  } else {
    g.screen = 'over';
    g.endReason = `Winter ended with ${g.coins} of ${GOAL_COINS} coins.`;
  }
}

function checkWin(g) {
  if (g.screen === 'play' && g.coins >= GOAL_COINS) {
    g.screen = 'win';
    g.endReason = `Goal reached on Day ${Math.min(g.day, TOTAL_DAYS)} — ${g.coins} coins!`;
  }
}

// ---- geometry helpers (shared with render/input) ---------------------

export function plotRect(g, idx) {
  const col = idx % PLOT_COLS;
  const row = Math.floor(idx / PLOT_COLS);
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP_X),
    y: GARDEN_Y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotCenter(g, idx) {
  const r = plotRect(g, idx);
  return { x: r.x + r.w / 2, y: r.y + r.h - 6 };
}

export function plotAtPoint(g, px, py) {
  for (let i = 0; i < g.plots.length; i++) {
    const r = plotRect(g, i);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return i;
  }
  return -1;
}
