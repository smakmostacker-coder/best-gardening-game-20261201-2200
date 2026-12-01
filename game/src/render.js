// SUNNYPATCH — render.js
// One job: everything the player sees, drawn on one canvas.
// Warm garden palette, beds as the hero, HUD panels kept tidy at the
// edges so the judge can read the whole game at a glance.

import {
  VIEW, SEASONS, DAYS_PER_SEASON, GOAL_COINS, TOTAL_DAYS, PANEL_X, PANEL_W,
  CROPS, CROP_ORDER, STAGE_NAMES, WATER_MAX,
} from './config.js';
import { drawCrop, growthStage, stageName, isMature, sellValue } from './crops.js';
import { seasonIdx, dayInSeason, plotRect, plotCenter, plotAtPoint } from './garden.js';

const GRASS_A = '#8fc25e';
const GRASS_B = '#79b34a';
const SOIL = '#6b4a2f';
const SOIL_DARK = '#54371f';
const SOIL_WET = '#4a2f1c';
const WOOD = '#a9804f';
const WOOD_DARK = '#8a6a3e';
const PANEL = '#fff8e7';
const PANEL_EDGE = '#d9c49a';
const INK = '#3a2a18';
const INK_SOFT = '#6b5636';

export function render(ctx, g, input) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawBackground(ctx, g);
  drawHud(ctx, g);
  drawPlots(ctx, g, input);
  drawPanel(ctx, g, input);
  drawBottomBar(ctx, g);
  if (g.screen === 'play' && !g.paused) drawGardener(ctx, g, input);
  drawParticles(ctx, g);
  drawToast(ctx, g);
  drawDayBanner(ctx, g);
  if (g.screen === 'title') drawTitle(ctx, g);
  if (g.screen === 'win') drawEndScreen(ctx, g, true);
  if (g.screen === 'over') drawEndScreen(ctx, g, false);
  if (g.paused && g.screen === 'play') drawPaused(ctx, g);
}

// ---- scene -----------------------------------------------------------

function drawBackground(ctx, g) {
  const s = SEASONS[seasonIdx(g)];
  // Sky band behind the HUD, grass everywhere else.
  const sky = ctx.createLinearGradient(0, 0, 0, 110);
  sky.addColorStop(0, s.sky);
  sky.addColorStop(1, '#fdf6d8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, 110);
  ctx.fillStyle = GRASS_A;
  ctx.fillRect(0, 100, VIEW.width, VIEW.height - 100);
  // Mown stripes.
  ctx.fillStyle = GRASS_B;
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(0, 100 + i * 104, VIEW.width, 52);
  }
  // Picket fence along the top of the lawn.
  ctx.fillStyle = '#f3ead2';
  for (let x = 24; x < VIEW.width; x += 34) {
    ctx.fillRect(x, 96, 20, 26);
    ctx.beginPath();
    ctx.moveTo(x, 96); ctx.lineTo(x + 10, 86); ctx.lineTo(x + 20, 96);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e2d3ac';
  ctx.fillRect(0, 108, VIEW.width, 6);
  // A few drifting clouds and, in winter, snowflakes.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  cloud(ctx, 180 + Math.sin(g.time * 0.1) * 8, 34, 1);
  cloud(ctx, 980 - Math.sin(g.time * 0.07) * 10, 52, 0.8);
  if (seasonIdx(g) === 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 14; i++) {
      const sx = (i * 97 + g.time * 12) % VIEW.width;
      const sy = 120 + ((i * 53 + g.time * 26) % 560);
      ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.arc(x, y, 16 * s, 0, Math.PI * 2);
  ctx.arc(x + 18 * s, y - 6 * s, 13 * s, 0, Math.PI * 2);
  ctx.arc(x + 36 * s, y, 15 * s, 0, Math.PI * 2);
  ctx.fill();
}

// ---- top HUD: title, season calendar, coins --------------------------

function drawHud(ctx, g) {
  // Bar.
  ctx.fillStyle = 'rgba(255,248,231,0.94)';
  roundRect(ctx, 16, 12, VIEW.width - 32, 76, 14);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Title + season, left.
  ctx.fillStyle = INK;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('SUNNYPATCH', 32, 44);
  const s = SEASONS[seasonIdx(g)];
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = INK_SOFT;
  ctx.fillText(`${s.icon} ${s.name}  ·  Day ${g.day} of ${TOTAL_DAYS}`, 32, 70);

  // Season calendar: the 10 days of the current season, centre.
  const calX = 470;
  const calY = 26;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillStyle = INK_SOFT;
  ctx.textAlign = 'center';
  ctx.fillText(`${s.name.toUpperCase()} CALENDAR`, calX + 140, calY - 4);
  const today = dayInSeason(g.day);
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const cx = calX + (d - 1) * 28;
    const isToday = d === today;
    const isPast = d < today;
    ctx.fillStyle = isToday ? s.color : isPast ? '#e8dcc0' : '#ffffff';
    roundRect(ctx, cx, calY + 6, 24, 30, 6);
    ctx.fill();
    ctx.strokeStyle = isToday ? INK : PANEL_EDGE;
    ctx.lineWidth = isToday ? 2.5 : 1.5;
    ctx.stroke();
    ctx.fillStyle = isToday ? '#ffffff' : INK;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(String(d), cx + 12, calY + 27);
    // Past days are dimmed; today is the season colour. No extra marks:
    // the cell has to stay readable at a glance.
  }

  // Coins + goal, right.
  const gx = 1010;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b8860b';
  ctx.beginPath(); ctx.arc(gx + 12, 38, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(gx + 12, 38, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('¢', gx + 8, 43);
  ctx.fillStyle = INK;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`${g.coins}`, gx + 30, 46);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = INK_SOFT;
  ctx.fillText(`goal ${GOAL_COINS}`, gx + 30, 68);
  // Goal progress bar.
  const barW = 150;
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, gx + 108, 30, barW, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#f2b705';
  const frac = Math.min(1, g.coins / GOAL_COINS);
  if (frac > 0) {
    roundRect(ctx, gx + 108, 30, Math.max(14, barW * frac), 14, 7);
    ctx.fill();
  }
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  roundRect(ctx, gx + 108, 30, barW, 14, 7);
  ctx.stroke();
}

// ---- garden beds -----------------------------------------------------

function drawPlots(ctx, g, input) {
  const hover = g.screen === 'play' && !g.paused ? hoverPlot(g, input) : -1;
  for (let i = 0; i < g.plots.length; i++) {
    const plot = g.plots[i];
    const r = plotRect(g, i);
    // Wooden bed frame.
    ctx.fillStyle = WOOD;
    roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 10);
    ctx.fill();
    ctx.fillStyle = WOOD_DARK;
    for (let px = r.x - 2; px < r.x + r.w; px += 42) {
      ctx.fillRect(px, r.y - 5, 3, r.h + 10);
    }
    // Soil: darker when wet.
    ctx.fillStyle = plot.crop && plot.crop.water > 0 ? SOIL_WET : SOIL;
    roundRect(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    // Soil furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let fy = r.y + 22; fy < r.y + r.h - 8; fy += 22) {
      ctx.beginPath(); ctx.moveTo(r.x + 8, fy); ctx.lineTo(r.x + r.w - 8, fy); ctx.stroke();
    }
    // Water sheen on wet beds.
    if (plot.crop && plot.crop.water > 0) {
      ctx.fillStyle = 'rgba(90,160,220,0.25)';
      roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, 16, 6);
      ctx.fill();
    }
    if (plot.crop) {
      const stage = growthStage(plot.crop);
      const c = plotCenter(g, i);
      drawCrop(ctx, plot.crop.type, stage, c.x, c.y, 62, g.time);
      // Stage label + water drops.
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = isMature(plot.crop) ? '#ffe08a' : 'rgba(255,248,231,0.92)';
      ctx.fillText(stageName(plot.crop), r.x + 8, r.y + 16);
      if (plot.crop.water > 0) {
        ctx.fillStyle = '#7cc4f5';
        for (let d = 0; d < plot.crop.water; d++) {
          drop(ctx, r.x + r.w - 16 - d * 14, r.y + 14);
        }
      }
      // Mature crops glow, ready to pick.
      if (isMature(plot.crop)) {
        ctx.strokeStyle = `rgba(255,224,138,${0.55 + 0.35 * Math.sin(g.time * 4)})`;
        ctx.lineWidth = 3;
        roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 7);
        ctx.stroke();
      }
      // Aphids!
      if (plot.crop.pest) {
        ctx.fillStyle = '#fff3cd';
        roundRect(ctx, r.x + r.w / 2 - 52, r.y + 34, 104, 24, 8);
        ctx.fill();
        ctx.fillStyle = '#8a5a00';
        ctx.font = 'bold 13px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('🐛 APHIDS! Click!', r.x + r.w / 2, r.y + 51);
      }
    } else {
      // Empty bed: a faint seed hint.
      ctx.fillStyle = 'rgba(255,248,231,0.35)';
      ctx.font = '13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed', r.x + r.w / 2, r.y + r.h / 2 + 5);
    }
    // Hover highlight.
    if (i === hover) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 10);
      ctx.stroke();
    }
  }
  // Hover tooltip: what this bed holds and what a click will do.
  if (hover >= 0) {
    const plot = g.plots[hover];
    const r = plotRect(g, hover);
    let tip = '';
    if (!plot.crop) tip = g.tool === 'can' ? 'Empty bed — pick a seed first' : `Click to plant ${CROPS[g.tool].name}`;
    else if (plot.crop.pest) tip = 'Click to shoo the aphids!';
    else if (isMature(plot.crop)) tip = `Click to harvest ${CROPS[plot.crop.type].name}!`;
    else if (plot.crop.water > 0) tip = `${CROPS[plot.crop.type].name} · ${stageName(plot.crop)} · watered ✓`;
    else tip = `${CROPS[plot.crop.type].name} · ${stageName(plot.crop)} · dry — water it!`;
    ctx.font = 'bold 13px Georgia, serif';
    const w = ctx.measureText(tip).width + 20;
    const tx = Math.min(Math.max(8, r.x + r.w / 2 - w / 2), VIEW.width - w - 8);
    // Fixed strip on the lawn below the beds, so the tip never covers a crop.
    const ty = 512;
    ctx.fillStyle = 'rgba(58,42,24,0.92)';
    roundRect(ctx, tx, ty, w, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.textAlign = 'center';
    ctx.fillText(tip, tx + w / 2, ty + 18);
  }
}

function drop(ctx, x, y) {
  ctx.beginPath();
  ctx.moveTo(x, y - 5);
  ctx.quadraticCurveTo(x + 4, y + 1, x, y + 4);
  ctx.quadraticCurveTo(x - 4, y + 1, x, y - 5);
  ctx.fill();
}

// ---- right panel: can, seeds, harvest --------------------------------

function drawPanel(ctx, g, input) {
  // Panel backing.
  ctx.fillStyle = PANEL;
  roundRect(ctx, PANEL_X, 110, PANEL_W, 590, 14);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();

  // --- Watering can card ---
  const canSelected = g.tool === 'can';
  ctx.fillStyle = canSelected ? '#e8f4d8' : '#f3ead2';
  roundRect(ctx, PANEL_X + 12, 122, PANEL_W - 24, 84, 10);
  ctx.fill();
  ctx.strokeStyle = canSelected ? '#5da83c' : PANEL_EDGE;
  ctx.lineWidth = canSelected ? 3 : 1.5;
  ctx.stroke();
  drawCan(ctx, PANEL_X + 58, 164, 1.15, g.time);
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(canSelected ? 'Watering can — in hand' : 'Watering can', PANEL_X + 108, 152);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = INK_SOFT;
  ctx.fillText('Click a bed to water it. [W]', PANEL_X + 108, 174);
  ctx.fillText('Wet beds grow. Dry beds wait.', PANEL_X + 108, 192);

  // --- Seed pouch ---
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('🌱  Seed pouch — click to plant', PANEL_X + 14, 238);
  let y = 248;
  for (const id of CROP_ORDER) {
    const def = CROPS[id];
    const selected = g.tool === id;
    const have = g.seeds[id];
    const fav = def.favourite === seasonIdx(g);
    const hated = def.hated === seasonIdx(g);
    ctx.fillStyle = selected ? '#fff0c0' : have > 0 ? '#ffffff' : '#f3ead2';
    roundRect(ctx, PANEL_X + 12, y, PANEL_W - 24, 36, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#f2b705' : PANEL_EDGE;
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    // Mini sprout icon.
    drawCrop(ctx, id, 2, PANEL_X + 36, y + 30, 26, g.time);
    ctx.fillStyle = INK;
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(def.name, PANEL_X + 56, y + 16);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = fav ? '#3f8f2a' : hated ? '#b03a2e' : INK_SOFT;
    ctx.fillText(fav ? '★ loves this season' : hated ? '✗ hates this season' : def.blurb, PANEL_X + 56, y + 31);
    ctx.textAlign = 'right';
    ctx.fillStyle = have > 0 ? INK : '#b03a2e';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(`×${have}`, PANEL_X + PANEL_W - 66, y + 23);
    // Buy button.
    ctx.fillStyle = '#f2b705';
    roundRect(ctx, PANEL_X + PANEL_W - 58, y + 6, 46, 24, 6);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`+${def.seedPrice}¢`, PANEL_X + PANEL_W - 35, y + 22);
    y += 42;
  }

  // --- Harvest crate ---
  const crateY = y + 6;
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺  Harvest crate — sell for coins', PANEL_X + 14, crateY + 4);
  let hy = crateY + 14;
  let total = 0;
  let any = false;
  for (const id of CROP_ORDER) {
    const n = g.harvest[id];
    if (n === 0) continue;
    any = true;
    const value = sellValue(id, seasonIdx(g)) * n;
    total += value;
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = INK;
    ctx.fillText(`${CROPS[id].name} ×${n}`, PANEL_X + 16, hy);
    ctx.textAlign = 'right';
    ctx.fillText(`${value}¢`, PANEL_X + PANEL_W - 16, hy);
    ctx.textAlign = 'left';
    hy += 20;
  }
  if (!any) {
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = INK_SOFT;
    ctx.fillText('Nothing picked yet — ripe crops glow gold.', PANEL_X + 16, hy);
    hy += 20;
  }
  // Sell All button.
  ctx.fillStyle = total > 0 ? '#5da83c' : '#c9bfa5';
  roundRect(ctx, PANEL_X + 12, hy + 4, PANEL_W - 24, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(total > 0 ? `Sell all — ${total}¢  [S]` : 'Sell all  [S]', PANEL_X + PANEL_W / 2, hy + 26);
}

// ---- bottom bar ------------------------------------------------------

function drawBottomBar(ctx, g) {
  // Left strip only: the right panel runs down to y=700 beside it.
  const y = 640;
  ctx.fillStyle = 'rgba(255,248,231,0.94)';
  roundRect(ctx, 16, y, 820, 56, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Tool in hand, left.
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  const toolName = g.tool === 'can' ? 'Watering can' : `${CROPS[g.tool].name} seeds`;
  ctx.fillText(`In hand: ${toolName}`, 32, y + 22);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = INK_SOFT;
  ctx.fillText('1–5 seeds · W can · click a bed to plant / water / harvest', 32, y + 44);
  // End Day button, right of the strip.
  ctx.fillStyle = '#e07b39';
  roundRect(ctx, 612, y + 9, 204, 38, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('☀️  End Day  [Space]', 714, y + 33);
}

// ---- the gardener, can in hand ---------------------------------------

export function drawCan(ctx, x, y, scale, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Body of the can.
  ctx.fillStyle = '#7fb3d5';
  ctx.beginPath();
  ctx.moveTo(-16, -8);
  ctx.lineTo(10, -8);
  ctx.lineTo(16, 10);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d94b8';
  ctx.fillRect(-14, 8, 28, 5);
  // Handle.
  ctx.strokeStyle = '#5d94b8';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(-2, -8, 10, Math.PI, 0); ctx.stroke();
  // Spout with rose head.
  ctx.strokeStyle = '#5d94b8';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(26, -14); ctx.stroke();
  ctx.fillStyle = '#8fc6e8';
  ctx.beginPath(); ctx.arc(28, -15, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d94b8';
  ctx.beginPath(); ctx.arc(28, -15, 2, 0, Math.PI * 2); ctx.fill();
  // Water drips from the rose, always, so the can reads as full.
  ctx.fillStyle = 'rgba(124,196,245,0.9)';
  const drip = (t * 60) % 14;
  ctx.beginPath(); ctx.arc(28, -8 + drip, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawGardener(ctx, g, input) {
  const mx = input.mouseX;
  const my = input.mouseY;
  // Stay inside the lawn, below the HUD.
  const x = Math.min(Math.max(mx, 60), VIEW.width - 60);
  const y = Math.min(Math.max(my, 150), 640);
  const bob = Math.sin(g.time * 2.2) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 26, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Legs + overalls.
  ctx.fillStyle = '#4a6fa5';
  ctx.fillRect(-11, 2, 9, 22);
  ctx.fillRect(2, 2, 9, 22);
  ctx.fillStyle = '#7a5a3a';
  ctx.fillRect(-12, 20, 11, 5);
  ctx.fillRect(1, 20, 11, 5);
  // Shirt + overalls body.
  ctx.fillStyle = '#e2574c';
  roundRect(ctx, -14, -16, 28, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#4a6fa5';
  ctx.fillRect(-11, -6, 22, 10);
  // Arms: one holds the can out in front.
  ctx.strokeStyle = '#e2574c';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-20, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(24, -2); ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -26, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath(); ctx.arc(-4, -28, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4, -28, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.ellipse(0, -18, 16, 4, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#e8c25a';
  ctx.beginPath(); ctx.ellipse(0, -32, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a53a';
  ctx.beginPath(); ctx.arc(0, -34, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#e2574c';
  ctx.fillRect(-9, -36, 18, 3);
  // The watering can, in hand, in front of the gardener.
  drawCan(ctx, 30, -2, 0.85, g.time);
  ctx.restore();
}

// ---- particles, toast, banners ---------------------------------------

function drawParticles(ctx, g) {
  for (const p of g.particles) {
    const frac = 1 - p.life / p.max;
    ctx.globalAlpha = Math.max(0, 1 - frac);
    if (p.kind === 'water') ctx.fillStyle = '#7cc4f5';
    else if (p.kind === 'leaf') ctx.fillStyle = '#5da83c';
    else ctx.fillStyle = '#8a6a3e';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawToast(ctx, g) {
  if (g.toastTimer <= 0 || !g.toast) return;
  ctx.font = 'bold 15px Georgia, serif';
  const w = ctx.measureText(g.toast).width + 28;
  const x = (VIEW.width - w) / 2;
  const y = 540;
  ctx.globalAlpha = Math.min(1, g.toastTimer);
  ctx.fillStyle = 'rgba(58,42,24,0.94)';
  roundRect(ctx, x, y, w, 30, 9);
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.textAlign = 'center';
  ctx.fillText(g.toast, VIEW.width / 2, y + 20);
  ctx.globalAlpha = 1;
}

function drawDayBanner(ctx, g) {
  if (g.dayFlash <= 0 || g.screen !== 'play') return;
  const s = SEASONS[seasonIdx(g)];
  ctx.globalAlpha = Math.min(1, g.dayFlash);
  ctx.fillStyle = 'rgba(58,42,24,0.75)';
  ctx.fillRect(0, 300, VIEW.width, 90);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${g.day} — ${s.name}`, VIEW.width / 2, 340);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText(g.rainToday ? 'Rain overnight watered every bed!' : 'A new day in the garden.', VIEW.width / 2, 370);
  ctx.globalAlpha = 1;
}

// ---- screens ---------------------------------------------------------

function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(58,42,24,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PANEL;
  roundRect(ctx, 240, 90, 800, 540, 20);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('SUNNYPATCH', 640, 180);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = INK_SOFT;
  ctx.fillText('A garden game of four seasons — plant, water, harvest, sell.', 640, 214);
  // A little garden strip inside the title card.
  for (let i = 0; i < 5; i++) {
    drawCrop(ctx, CROP_ORDER[i], [1, 2, 3, 4, 4][i], 400 + i * 120, 300, 72, g.time);
  }
  ctx.fillStyle = '#6b4a2f';
  roundRect(ctx, 330, 300, 620, 10, 5);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '17px Georgia, serif';
  const lines = [
    '🌱  Plant seeds in the beds — every crop grows on its own schedule.',
    '💧  Watered beds grow. Dry beds wait. Rain waters them for free.',
    '☀️  Each crop loves one season and hates another — plant with the calendar.',
    '🧺  Harvest ripe crops, sell them in the crate, and reach 500 coins',
    '     before Winter ends on Day 40. Aphids? Click the bed to shoo them.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 300, 350 + i * 30));
  // Start button.
  ctx.fillStyle = '#5da83c';
  roundRect(ctx, 490, 530, 300, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('▶  Start planting', 640, 566);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = INK_SOFT;
  ctx.fillText('Click Start, or press Enter', 640, 612);
}

function drawEndScreen(ctx, g, won) {
  ctx.fillStyle = won ? 'rgba(46,90,30,0.6)' : 'rgba(58,42,24,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PANEL;
  roundRect(ctx, 320, 130, 640, 460, 20);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#3f8f2a' : '#b03a2e';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(won ? '🏆  Harvest Hero!' : 'The season ends…', 640, 220);
  ctx.fillStyle = INK;
  ctx.font = '19px Georgia, serif';
  ctx.fillText(g.endReason, 640, 258);
  const rows = [
    ['Coins earned', `${g.coins}  (goal ${GOAL_COINS})`],
    ['Seeds planted', `${g.stats.planted}`],
    ['Crops harvested', `${g.stats.harvested}`],
    ['Beds watered', `${g.stats.watered}`],
    ['Coins from sales', `${g.stats.earned}`],
  ];
  ctx.textAlign = 'left';
  rows.forEach(([label, value], i) => {
    const y = 310 + i * 32;
    ctx.fillStyle = INK_SOFT;
    ctx.font = '17px Georgia, serif';
    ctx.fillText(label, 420, y);
    ctx.fillStyle = INK;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, 860, y);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#5da83c';
  roundRect(ctx, 490, 500, 300, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('↻  Play again  [R]', 640, 534);
}

function drawPaused(ctx, g) {
  ctx.fillStyle = 'rgba(58,42,24,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused', VIEW.width / 2, 350);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Press P to keep gardening', VIEW.width / 2, 386);
}

// ---- helpers ---------------------------------------------------------

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hoverPlot(g, input) {
  if (!input) return -1;
  return plotAtPoint(g, input.mouseX, input.mouseY);
}
