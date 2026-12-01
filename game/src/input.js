// SUNNYPATCH — input.js
// One job: keyboard and mouse, turned into garden actions.
// Click routing: title button, beds, seed pouch, buy buttons, Sell All,
// End Day, and the end-screen restart. A script field lets the
// screenshot modes drive the same handlers with scripted input.

import { CROPS, CROP_ORDER, PANEL_X, PANEL_W } from './config.js';
import { isMature } from './crops.js';
import {
  startGame, selectTool, clickPlot, buySeed, sellAll, endDay, plotAtPoint,
} from './garden.js';

export function createInput(canvas) {
  const input = {
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    keys: new Set(),
    script: null, // { mouseX, mouseY, click?: fn } — set by shots.js
    onAction: null, // (name) => void — set by main.js for sounds
  };

  function toGameCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toGameCoords(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGameCoords(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    if (e.button === 0) handleClick(input, p.x, p.y);
  });
  canvas.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys.add(e.key.toLowerCase());
    handleKey(input, e.key.toLowerCase());
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => input.keys.clear());

  return input;
}

// The garden object is attached by main.js (input.garden = g).
export function handleClick(input, x, y) {
  const g = input.garden;
  if (!g) return;
  if (input.script && input.script.click) { input.script.click(x, y); return; }
  routeClick(input, g, x, y);
}

export function routeClick(input, g, x, y) {
  const act = input.onAction || (() => {});
  if (g.screen === 'title') {
    // Start button: the green card button.
    if (x >= 490 && x <= 790 && y >= 530 && y <= 586) {
      startGame(g);
      act('start');
    }
    return;
  }
  if (g.screen === 'win' || g.screen === 'over') {
    if (x >= 490 && x <= 790 && y >= 500 && y <= 552) {
      startGame(g);
      act('start');
    }
    return;
  }
  if (g.paused) return;

  // End Day button (bottom bar, right of the left strip).
  if (x >= 612 && x <= 816 && y >= 649 && y <= 687) {
    endDay(g);
    act('dawn');
    return;
  }

  // Right panel: watering can card, seed rows, buy buttons, Sell All.
  if (x >= PANEL_X && x <= PANEL_X + PANEL_W) {
    // Can card.
    if (y >= 122 && y <= 206) {
      selectTool(g, 'can');
      act('select');
      return;
    }
    // Seed rows: 5 rows starting at y=248, 42px apart, 36px tall.
    for (let i = 0; i < CROP_ORDER.length; i++) {
      const rowY = 248 + i * 42;
      if (y >= rowY && y <= rowY + 36) {
        const id = CROP_ORDER[i];
        // Buy button, right side of the row.
        if (x >= PANEL_X + PANEL_W - 58 && x <= PANEL_X + PANEL_W - 12) {
          const ok = buySeed(g, id);
          act(ok === true ? 'buy' : 'error');
        } else {
          selectTool(g, id);
          act('select');
        }
        return;
      }
    }
    // Sell All button: its y depends on how many harvest rows there are;
    // recompute it the same way render.js does.
    const crateY = 248 + CROP_ORDER.length * 42 + 6;
    let hy = crateY + 14;
    let any = false;
    for (const id of CROP_ORDER) {
      if (g.harvest[id] > 0) { any = true; hy += 20; }
    }
    if (!any) hy += 20;
    if (y >= hy + 4 && y <= hy + 38) {
      const sold = sellAll(g);
      act(sold === 'error' ? 'error' : 'coin');
      return;
    }
    return;
  }

  // Garden beds.
  const plot = plotAtPoint(g, x, y);
  if (plot >= 0) {
    const before = g.plots[plot].crop;
    const wasMature = before ? isMature(before) : false;
    const wasPest = before ? before.pest : false;
    const res = clickPlot(g, plot);
    if (res === 'error') { act('error'); return; }
    if (res !== true) return;
    if (!before) act('plant');
    else if (wasPest) act('shoo');
    else if (wasMature) act('harvest');
    else act('water');
    return;
  }
}

export function handleKey(input, key) {
  const g = input.garden;
  if (!g) return;
  const act = input.onAction || (() => {});
  if (key === 'm') { act('mute'); return; }
  if (g.screen === 'title' && (key === 'enter' || key === ' ')) {
    startGame(g);
    act('start');
    return;
  }
  if ((g.screen === 'win' || g.screen === 'over') && key === 'r') {
    startGame(g);
    act('start');
    return;
  }
  if (g.screen !== 'play') return;
  if (key === 'p') {
    g.paused = !g.paused;
    act('select');
    return;
  }
  if (g.paused) return;
  if (key === ' ') {
    endDay(g);
    act('dawn');
    return;
  }
  if (key === 'w' || key === '0') { selectTool(g, 'can'); act('select'); return; }
  if (key === 's') {
    const sold = sellAll(g);
    act(sold === 'error' ? 'error' : 'coin');
    return;
  }
  if (key === 'r') { startGame(g); act('start'); return; }
  for (const id of CROP_ORDER) {
    if (key === CROPS[id].key) {
      selectTool(g, id);
      act('select');
      return;
    }
  }
}
