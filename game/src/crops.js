// SUNNYPATCH — crops.js
// One job: what a crop looks like at every stage of growth.
// Every sprite is drawn in code on the canvas — no image files —
// so each crop stays recognisable from seed to harvest.

import { CROPS, STAGE_NAMES } from './config.js';

// Stage of a planted crop: 0 seed .. 4 mature.
export function growthStage(crop) {
  if (!crop) return -1;
  const def = CROPS[crop.type];
  if (crop.age >= def.growDays) return 4;
  return Math.min(3, Math.floor((crop.age / def.growDays) * 4));
}

export function stageName(crop) {
  const s = growthStage(crop);
  return s < 0 ? 'Empty' : STAGE_NAMES[s];
}

export function isMature(crop) {
  return !!crop && crop.age >= CROPS[crop.type].growDays;
}

// Sell value of one harvested crop, with the favourite-season bonus.
export function sellValue(type, seasonIdx) {
  const def = CROPS[type];
  if (def.favourite === seasonIdx) return Math.round(def.sellPrice * 1.5);
  return def.sellPrice;
}

// ---- sprite drawing -------------------------------------------------
// drawCrop(ctx, type, stage, x, y, size, t): draws the plant centred on
// (x, y) — y is the soil line — at the given size. t is a clock in
// seconds, used for a gentle sway so the garden feels alive.

export function drawCrop(ctx, type, stage, x, y, size, t) {
  const def = CROPS[type];
  const s = size / 64; // sprites are authored on a 64px grid
  const sway = Math.sin(t * 1.4 + x * 0.05) * 1.6 * s;
  ctx.save();
  ctx.translate(x + sway, y);

  if (stage === 0) {
    // Seeds: three little dots pressed into the soil.
    ctx.fillStyle = '#e8d9a8';
    ctx.beginPath(); ctx.arc(-10 * s, -3 * s, 3.2 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -5 * s, 3.2 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10 * s, -3 * s, 3.2 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9b078';
    ctx.beginPath(); ctx.arc(-10 * s, -2 * s, 1.2 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -4 * s, 1.2 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10 * s, -2 * s, 1.2 * s, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  // Stem, shared by stages 1-4, taller as the plant grows.
  const stemH = [0, 14, 26, 34, 38][stage] * s;
  const stemW = (stage === 1 ? 2.2 : 3) * s;
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = stemW;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4 * s, -stemH * 0.5, 0, -stemH);
  ctx.stroke();

  if (stage === 1) {
    // Sprout: two tiny leaves.
    drawLeaf(ctx, -6 * s, -stemH + 2 * s, -0.9, 7 * s, def.sprout);
    drawLeaf(ctx, 6 * s, -stemH + 2 * s, 0.9, 7 * s, def.sprout);
    ctx.restore();
    return;
  }

  // Leaves, shared by stages 2-4.
  drawLeaf(ctx, -9 * s, -stemH * 0.55, -0.8, 11 * s, def.leaf);
  drawLeaf(ctx, 9 * s, -stemH * 0.6, 0.8, 11 * s, def.leaf);
  drawLeaf(ctx, -6 * s, -stemH * 0.85, -0.5, 9 * s, def.leaf);
  drawLeaf(ctx, 6 * s, -stemH * 0.85, 0.5, 9 * s, def.leaf);

  if (stage === 2) { ctx.restore(); return; }

  // Stage 3: buds. Stage 4: the crop itself, drawn per type.
  if (stage === 3) {
    ctx.fillStyle = def.fruit;
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(-4 * s, -stemH - 2 * s, 3.5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5 * s, -stemH - 4 * s, 3.5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -stemH - 8 * s, 3.5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
    return;
  }

  drawFruit(ctx, type, stemH, s, def);
  ctx.restore();
}

function drawLeaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len * 0.45, len * 0.32, len * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFruit(ctx, type, stemH, s, def) {
  const top = -stemH;
  if (type === 'bean') {
    // A curling vine with three pale pods.
    ctx.strokeStyle = '#4d9c33';
    ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(0, top); ctx.quadraticCurveTo(14 * s, top - 8 * s, 8 * s, top - 16 * s); ctx.stroke();
    ctx.fillStyle = def.fruit;
    pod(ctx, -10 * s, top - 2 * s, -0.5, s);
    pod(ctx, 8 * s, top - 6 * s, 0.4, s);
    pod(ctx, -2 * s, top - 12 * s, 0.1, s);
  } else if (type === 'petal') {
    // One big sunny flower, petals around a brown heart.
    flower(ctx, 0, top - 6 * s, 13 * s, '#ffcf3d', '#7a4a12', s);
    flower(ctx, -12 * s, top + 2 * s, 8 * s, '#ffb400', '#7a4a12', s);
    flower(ctx, 12 * s, top + 2 * s, 8 * s, '#ffb400', '#7a4a12', s);
  } else if (type === 'melon') {
    // Two heavy striped melons resting on the soil.
    melon(ctx, -11 * s, -7 * s, 13 * s, s);
    melon(ctx, 12 * s, -6 * s, 10 * s, s);
  } else if (type === 'pepper') {
    // Three red peppers hanging down.
    pepper(ctx, -11 * s, top + 2 * s, s);
    pepper(ctx, 0, top + 6 * s, s);
    pepper(ctx, 11 * s, top + 2 * s, s);
  } else if (type === 'berry') {
    // A cluster of frosty purple berries.
    berry(ctx, -10 * s, top - 2 * s, 5 * s, s);
    berry(ctx, 0, top - 8 * s, 5.5 * s, s);
    berry(ctx, 10 * s, top - 2 * s, 5 * s, s);
    berry(ctx, -5 * s, top + 4 * s, 4.5 * s, s);
    berry(ctx, 6 * s, top + 4 * s, 4.5 * s, s);
  }
}

function pod(ctx, x, y, angle, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#8fce5a';
  ctx.beginPath(); ctx.ellipse(0, 0, 4 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6db33f';
  ctx.beginPath(); ctx.arc(-1 * s, -4 * s, 1.2 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1 * s, 1 * s, 1.2 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-1 * s, 5 * s, 1.2 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function flower(ctx, x, y, r, petalColor, heartColor, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i / 8) * Math.PI * 2);
    ctx.beginPath(); ctx.ellipse(0, -r * 0.72, r * 0.28, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = heartColor;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a86a1e';
  ctx.beginPath(); ctx.arc(-r * 0.12, -r * 0.1, r * 0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(r * 0.14, r * 0.12, r * 0.08, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function melon(ctx, x, y, r, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#a8d94e';
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7cb342';
  ctx.lineWidth = 1.6 * s;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.ellipse(i * r * 0.35, 0, r * 0.45, r * 0.85, 0, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
  }
  ctx.fillStyle = '#5d8f2e';
  ctx.beginPath(); ctx.arc(0, -r * 0.7, 2 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function pepper(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#e2452c';
  ctx.beginPath();
  ctx.moveTo(0, -8 * s);
  ctx.bezierCurveTo(7 * s, -8 * s, 7 * s, 4 * s, 2 * s, 10 * s);
  ctx.bezierCurveTo(0, 12 * s, -2 * s, 10 * s, -2 * s, 10 * s);
  ctx.bezierCurveTo(-7 * s, 4 * s, -7 * s, -8 * s, 0, -8 * s);
  ctx.fill();
  ctx.strokeStyle = '#3a7d2c';
  ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(0, -8 * s); ctx.quadraticCurveTo(2 * s, -13 * s, 5 * s, -13 * s); ctx.stroke();
  ctx.fillStyle = '#f2705a';
  ctx.beginPath(); ctx.ellipse(-2.5 * s, 0, 1.6 * s, 5 * s, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function berry(ctx, x, y, r, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#7b5fc7';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9d86e0';
  ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.35, r * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3fa8';
  ctx.beginPath(); ctx.arc(r * 0.25, r * 0.3, r * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
