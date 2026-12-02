// All canvas drawing for Willowdale: sky, beds, crops at four growth stages,
// Mabel, the four named pests with readable state badges, weather, HUD, shop
// and every overlay screen. Code-drawn art only — no image assets.
import { BEDS, CROPS, CROP_BY_ID, JOBS, MEDALS, PESTS, SEASONS, TOOLS, VIEW } from './config.js';
import { seasonName, isDaytime, gardenHealth, jobById } from './world.js';

export const BED = { x0: 292, y0: 138, dx: 156, dy: 148, w: 142, h: 112 };
export const TOOLBAR = { x: 10, y: 56, w: 154, rowH: 30 };
export const SHOP = { x: 884, y: 56, w: 130, rowH: 46 };
export const HUD_BUTTONS = [
  { id: 'jobs', label: 'Jobs', x: 876, y: 14, w: 44, h: 28 },
  { id: 'medals', label: 'Medals', x: 924, y: 14, w: 52, h: 28 },
  { id: 'journal', label: 'Log', x: 980, y: 14, w: 36, h: 28 },
];
export const SPEED_RECT = { x: 890, y: 640, w: 58, h: 26 };
export const MUTE_RECT = { x: 954, y: 640, w: 58, h: 26 };
export const TITLE_BUTTONS = [
  { id: 'start', label: '▶  Start Gardening', y: 416 },
  { id: 'free', label: '🌿  Free Garden (no jobs, no losing)', y: 456 },
  { id: 'continue', label: '↻  Continue autosave', y: 496 },
];
export const OVER_BUTTON = { x: 382, y: 410, w: 260, h: 40 };

export function seedRect(i) {
  const col = i % 2;
  const row = Math.floor(i / 2);
  const sy = TOOLBAR.y + TOOLS.length * TOOLBAR.rowH + 8;
  return { x: TOOLBAR.x + col * 76, y: sy + 14 + row * 31, w: 72, h: 28 };
}

export function shopRect(i) {
  return { x: SHOP.x, y: SHOP.y + 22 + i * SHOP.rowH, w: SHOP.w, h: SHOP.rowH - 6 };
}

export function saveSlotRect(s) {
  return { x: 332 + s * 125, y: 158 + 12 * 32 + 56, w: 110, h: 30 };
}

export function loadSlotRect(s) {
  return { x: 332 + s * 125, y: 552, w: 110, h: 28 };
}

export function bedRect(i) {
  const col = i % BEDS.cols;
  const row = Math.floor(i / BEDS.cols);
  return { x: BED.x0 + col * BED.dx, y: BED.y0 + row * BED.dy, w: BED.w, h: BED.h };
}

export function bedAt(x, y) {
  for (let i = 0; i < BEDS.count; i += 1) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function toolRect(i) {
  return { x: TOOLBAR.x, y: TOOLBAR.y + i * TOOLBAR.rowH, w: TOOLBAR.w, h: TOOLBAR.rowH - 4 };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size = 13, color = '#2c2417', align = 'left', weight = '') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// ---- sky & weather ----

function skyColors(state) {
  const t = state.timeOfDay;
  const season = seasonName(state);
  if (t < 0.05 || t >= 0.85) return ['#1d2b4a', '#3a4a6b']; // night
  if (t < 0.2) return ['#f7c873', '#a8d8ea']; // dawn
  if (t > 0.7) return ['#f08a5a', '#7a6a9a']; // dusk
  if (season === 'Winter') return ['#bcd6ea', '#e8f0f8'];
  if (season === 'Autumn') return ['#a8d0e8', '#f2d8a0'];
  return ['#7ec8f0', '#c8ecf7'];
}

function drawSky(ctx, state) {
  const [top, bottom] = skyColors(state);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun or moon arc.
  const t = state.timeOfDay;
  const angle = Math.PI * (0.05 + (t - 0.05) * 1.05 / 0.8);
  const sx = 60 + (t / 1) * 900;
  const sy = 120 - Math.sin(Math.min(1, Math.max(0, (t - 0.05) / 0.8)) * Math.PI) * 70;
  if (isDaytime(state)) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(sx, sy, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillStyle = '#f0ead0';
    ctx.beginPath(); ctx.arc(880, 70, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = skyColors(state)[0];
    ctx.beginPath(); ctx.arc(872, 64, 19, 0, Math.PI * 2); ctx.fill();
  }
  // Distant hills.
  ctx.fillStyle = seasonName(state) === 'Winter' ? '#dfe9f2' : seasonName(state) === 'Autumn' ? '#c98f4e' : '#6db35a';
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.quadraticCurveTo(260, 540, 520, 595);
  ctx.quadraticCurveTo(780, 640, 1024, 575);
  ctx.lineTo(1024, 700); ctx.lineTo(0, 700);
  ctx.closePath(); ctx.fill();
  // Weather particles.
  if (state.weather === 'Rain' || state.weather === 'Storm') {
    ctx.strokeStyle = 'rgba(120, 170, 220, 0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i += 1) {
      const px = ((i * 173 + state.timeOfDay * 4000) % 1024);
      const py = ((i * 97 + state.timeOfDay * 9000) % 700);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 6, py + 14); ctx.stroke();
    }
  }
  if (state.weather === 'Snow') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (let i = 0; i < 50; i += 1) {
      const px = ((i * 211 + state.timeOfDay * 2000) % 1024);
      const py = ((i * 131 + state.timeOfDay * 5000) % 700);
      ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (state.weather === 'Storm') {
    ctx.fillStyle = 'rgba(60, 60, 80, 0.55)';
    ctx.beginPath(); ctx.ellipse(300, 60, 220, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(700, 44, 260, 30, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- crops ----

function drawCrop(ctx, crop, growth, wither, cx, cy) {
  const stage = growth >= 100 ? 3 : growth >= 60 ? 2 : growth >= 25 ? 1 : 0;
  const wilt = wither > 0.3;
  const leaf = wilt ? '#8a7a4a' : crop.leaf;
  ctx.save();
  ctx.translate(cx, cy);
  if (stage === 0) {
    // Sprout: two small leaves.
    ctx.strokeStyle = leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -12, -14, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -12, 14, -16); ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath(); ctx.ellipse(-14, -17, 7, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(14, -17, 7, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Bush.
    const s = stage === 1 ? 0.7 : stage === 2 ? 1 : 1.25;
    ctx.fillStyle = leaf;
    for (const [ox, oy, r] of [[-12, -6, 12], [12, -6, 12], [0, -16, 14], [-6, -14, 10], [7, -14, 10]]) {
      ctx.beginPath(); ctx.arc(ox * s, oy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
    if (stage >= 2) {
      // Buds.
      ctx.fillStyle = crop.color;
      for (const [ox, oy] of [[-10, -14], [10, -12], [0, -22]]) {
        ctx.beginPath(); ctx.arc(ox * s, oy * s, 4 * s, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (stage === 3) {
      // Ripe fruit, plump and bright.
      ctx.fillStyle = crop.color;
      for (const [ox, oy, r] of [[-14, -4, 8], [12, -8, 8], [0, 2, 9], [-4, -18, 7], [14, 4, 6]]) {
        ctx.beginPath(); ctx.arc(ox * s, oy * s, r * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.arc(ox * s - 2, oy * s - 2, 2.5 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = crop.color;
      }
    }
  }
  ctx.restore();
}

function drawBed(ctx, state, i, hover) {
  const r = bedRect(i);
  const bed = state.beds[i];
  const ripe = bed.crop && bed.growth >= 100;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  rr(ctx, r.x + 3, r.y + 4, r.w, r.h, 12); ctx.fill();
  // Soil: darker when moist.
  const moist = bed.moisture;
  const soil = moist > 0.6 ? '#5a3a22' : moist > 0.3 ? '#6e4a2e' : '#8a6238';
  ctx.fillStyle = soil;
  rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
  ctx.strokeStyle = hover ? '#ffd94d' : '#4a2f1a';
  ctx.lineWidth = hover ? 3 : 2;
  rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
  // Soil rows.
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 1;
  for (let k = 1; k < 4; k += 1) {
    ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + (r.h / 4) * k); ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * k); ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h - 26;
  if (bed.weed) {
    ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 2;
    for (const ox of [-40, -12, 18, 44]) {
      ctx.beginPath(); ctx.moveTo(cx + ox, cy + 8);
      ctx.lineTo(cx + ox - 5, cy - 12); ctx.moveTo(cx + ox, cy + 8); ctx.lineTo(cx + ox + 5, cy - 14);
      ctx.stroke();
    }
    text(ctx, 'WEEDS!', cx, r.y + 16, 11, '#ffe08a', 'center', 'bold');
  }
  if (bed.crop) {
    const crop = CROP_BY_ID[bed.crop];
    drawCrop(ctx, crop, bed.growth, bed.wither, cx, cy);
    if (bed.fertilized) {
      text(ctx, '✦ fertilized', cx, r.y + 16, 10, '#ffe08a', 'center', 'bold');
    }
    // Growth bar.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    rr(ctx, r.x + 12, r.y + r.h - 12, r.w - 24, 6, 3); ctx.fill();
    ctx.fillStyle = ripe ? '#ffd94d' : '#8fce5a';
    rr(ctx, r.x + 12, r.y + r.h - 12, (r.w - 24) * (bed.growth / 100), 6, 3); ctx.fill();
    if (ripe) text(ctx, 'RIPE — click to harvest!', cx, r.y + r.h - 24, 11, '#fff3c4', 'center', 'bold');
    else text(ctx, crop.name, cx, r.y + 16, 11, '#f5ead0', 'center', 'bold');
  } else if (!bed.weed) {
    text(ctx, 'empty bed', cx, r.y + r.h / 2, 12, 'rgba(245,234,208,0.6)', 'center');
  }
  // Moisture drops.
  for (let k = 0; k < 3; k += 1) {
    ctx.fillStyle = bed.moisture > (k + 1) / 3 ? '#7ec8f7' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(r.x + r.w - 16 - k * 14, r.y + 14, 4, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- Mabel & pests ----

export function drawMabel(ctx, x, y, tool) {
  ctx.save();
  ctx.translate(x, y);
  // Body: green apron dress.
  ctx.fillStyle = '#4a7d3a';
  ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.lineTo(16, 26); ctx.lineTo(-16, 26); ctx.closePath(); ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -12, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7d038';
  ctx.beginPath(); ctx.ellipse(0, -19, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -20, 10, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#e2483d';
  ctx.fillRect(-10, -21, 20, 3);
  // Eyes + smile.
  ctx.fillStyle = '#2c2417';
  ctx.beginPath(); ctx.arc(-4, -13, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4, -13, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2c2417'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, -9, 4, 0.2, Math.PI - 0.2); ctx.stroke();
  // Tool in hand.
  if (tool === 'can') {
    ctx.fillStyle = '#7a9e2e';
    rr(ctx, 12, -6, 16, 10, 3); ctx.fill();
    ctx.strokeStyle = '#7a9e2e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(28, -2); ctx.lineTo(36, 4); ctx.stroke();
  } else if (tool === 'net') {
    ctx.strokeStyle = '#8a6fb8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(14, -4); ctx.lineTo(30, -20); ctx.stroke();
    ctx.strokeStyle = '#c8b8e8';
    ctx.beginPath(); ctx.arc(32, -24, 8, 0, Math.PI * 2); ctx.stroke();
  } else if (tool === 'hoe') {
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(14, -4); ctx.lineTo(30, -18); ctx.stroke();
    ctx.fillStyle = '#9aa0a8';
    ctx.fillRect(28, -24, 10, 5);
  }
  ctx.restore();
}

const PEST_COLORS = { SNEAK: '#f2c14e', NIBBLE: '#e2483d', BOLT: '#7ec8f7', HIDE: '#9aa0a8', GRAZE: '#f2c14e', SWARM: '#e2483d', DRAIN: '#e2483d', FLEE: '#7ec8f7', CRAWL: '#f2c14e', MUNCH: '#e2483d', CURL: '#9aa0a8', RETREAT: '#7ec8f7', CIRCLE: '#f2c14e', SWOOP: '#e2483d', PECK: '#e2483d' };

function drawPest(ctx, pest) {
  const def = PESTS[pest.type];
  const stateName = def.states[pest.stateIdx];
  ctx.save();
  ctx.translate(pest.x, pest.y);
  if (pest.type === 'rabbit') {
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -6, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.ellipse(12, -20, 3.5, 10, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(19, -20, 3.5, 10, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-18, -2, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c2417';
    ctx.beginPath(); ctx.arc(19, -8, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (pest.type === 'aphid') {
    for (let i = 0; i < 9; i += 1) {
      const a = i * 0.7 + pest.stateT;
      const ox = Math.cos(a) * 16;
      const oy = Math.sin(a * 1.3) * 10;
      ctx.fillStyle = i % 2 ? '#5a7d1e' : '#8ab83e';
      ctx.beginPath(); ctx.arc(ox, oy, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (pest.type === 'slug') {
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(15, -6, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = def.color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(13, -12); ctx.lineTo(10, -20); ctx.moveTo(17, -12); ctx.lineTo(20, -20); ctx.stroke();
    ctx.fillStyle = '#2c2417';
    ctx.beginPath(); ctx.arc(10, -20, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, -20, 1.6, 0, Math.PI * 2); ctx.fill();
  } else if (pest.type === 'crow') {
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -6, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.moveTo(22, -7); ctx.lineTo(32, -4); ctx.lineTo(22, -2); ctx.closePath(); ctx.fill();
    const flap = Math.sin(pest.stateT * 10) * 10;
    ctx.fillStyle = '#1e1e28';
    ctx.beginPath(); ctx.moveTo(-6, -2); ctx.quadraticCurveTo(-20, -22 - flap, -30, -8 - flap); ctx.lineTo(-8, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(18, -8, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Readable state badge above the pest.
  const label = `${def.name.split(' the ')[0]}: ${stateName}`;
  ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
  const w = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(20, 20, 30, 0.85)';
  rr(ctx, pest.x - w / 2, pest.y - 52, w, 18, 9); ctx.fill();
  ctx.fillStyle = PEST_COLORS[stateName] || '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, pest.x, pest.y - 43);
}

// ---- HUD, toolbar, shop ----

function drawHUD(ctx, state, ui) {
  ctx.fillStyle = 'rgba(30, 26, 18, 0.82)';
  rr(ctx, 8, 8, 1008, 40, 10); ctx.fill();
  text(ctx, '🌻 WILLOWDALE', 22, 28, 16, '#ffd94d', 'left', 'bold');
  text(ctx, `Mabel's Garden`, 182, 28, 12, '#f5ead0');
  text(ctx, `🪙 ${state.coins}`, 312, 28, 16, '#ffd94d', 'left', 'bold');
  text(ctx, `Day ${state.day} / 20`, 400, 28, 14, '#fff');
  text(ctx, seasonName(state), 490, 28, 14, '#fff', 'left', 'bold');
  const wIcon = { Sunny: '☀️', Cloudy: '☁️', Rain: '🌧️', Storm: '⛈️', Snow: '❄️' }[state.weather] || '☀️';
  text(ctx, `${wIcon} ${state.weather}`, 570, 28, 14, '#fff');
  // Day/night dial.
  ctx.fillStyle = '#2c2417';
  ctx.beginPath(); ctx.arc(690, 28, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(690, 28, 12, -Math.PI / 2, -Math.PI / 2 + state.timeOfDay * Math.PI * 2); ctx.stroke();
  text(ctx, isDaytime(state) ? 'Day' : 'Night', 710, 28, 12, '#fff');
  // Garden health.
  text(ctx, 'Garden', 770, 28, 12, '#fff');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 820, 20, 70, 14, 7); ctx.fill();
  ctx.fillStyle = gardenHealth(state) > 50 ? '#8fce5a' : gardenHealth(state) > 25 ? '#f2c14e' : '#e2483d';
  rr(ctx, 820, 20, 70 * (gardenHealth(state) / 100), 14, 7); ctx.fill();
  // Buttons.
  for (const b of HUD_BUTTONS) {
    ctx.fillStyle = ui.panel === b.id ? '#ffd94d' : '#f5ead0';
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 12, '#2c2417', 'center', 'bold');
  }
}

function drawToolbar(ctx, state, ui) {
  ctx.fillStyle = 'rgba(30, 26, 18, 0.72)';
  rr(ctx, TOOLBAR.x, TOOLBAR.y - 6, TOOLBAR.w + 6, 546, 10); ctx.fill();
  text(ctx, 'TOOLS', TOOLBAR.x + 12, TOOLBAR.y + 8, 12, '#ffd94d', 'left', 'bold');
  TOOLS.forEach((tool, i) => {
    const r = toolRect(i);
    const owned = state.owned[tool.id];
    const active = state.selectedTool === tool.id;
    ctx.fillStyle = active ? '#ffd94d' : owned ? '#f5ead0' : '#8a8070';
    rr(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill();
    text(ctx, `${tool.key} ${tool.name}`, r.x + 8, r.y + r.h / 2, 11, '#2c2417', 'left', owned ? 'bold' : '');
    if (!owned) text(ctx, `${tool.price}c`, r.x + r.w - 8, r.y + r.h / 2, 10, '#5a4a3a', 'right');
  });
  const sy = TOOLBAR.y + TOOLS.length * TOOLBAR.rowH + 8;
  text(ctx, 'SEEDS — pick one', TOOLBAR.x + 2, sy, 11, '#ffd94d', 'left', 'bold');
  CROPS.forEach((crop, i) => {
    const r = seedRect(i);
    const active = state.selectedCrop === crop.id;
    ctx.fillStyle = active ? '#ffd94d' : 'rgba(245,234,208,0.9)';
    rr(ctx, r.x, r.y, r.w, r.h, 6); ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(r.x + 9, r.y + 10, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, r.x + 18, r.y + 10, 10, '#2c2417');
    text(ctx, `${crop.seed} coins`, r.x + 9, r.y + 21, 8, '#5a4a3a');
  });
}

function drawShop(ctx, state, ui) {
  ctx.fillStyle = 'rgba(30, 26, 18, 0.72)';
  rr(ctx, SHOP.x - 6, SHOP.y - 6, SHOP.w + 12, 252, 10); ctx.fill();
  text(ctx, 'GARDEN SHOP', SHOP.x + 6, SHOP.y + 8, 12, '#ffd94d', 'left', 'bold');
  const items = [
    { id: 'sprinkler', name: 'Sprinkler', price: 60, desc: 'Waters all beds' },
    { id: 'fertilizer', name: 'Fertilizer', price: 25, desc: 'Growth x2 / day' },
    { id: 'scarecrow', name: 'Scarecrow', price: 40, desc: 'Scares the crow' },
    { id: 'fence', name: 'Rabbit Fence', price: 50, desc: 'Blocks the rabbit' },
  ];
  items.forEach((item, i) => {
    const y = SHOP.y + 22 + i * SHOP.rowH;
    const owned = state.owned[item.id];
    ctx.fillStyle = owned ? '#8fce5a' : '#f5ead0';
    rr(ctx, SHOP.x, y, SHOP.w, SHOP.rowH - 6, 7); ctx.fill();
    text(ctx, owned ? `✓ ${item.name}` : `${item.name} — ${item.price}c`, SHOP.x + 8, y + 12, 11, '#2c2417', 'left', 'bold');
    text(ctx, item.desc, SHOP.x + 8, y + 28, 10, '#5a4a3a');
  });
  text(ctx, 'Click a shop item', SHOP.x + 6, SHOP.y + 22 + 4 * SHOP.rowH + 6, 10, '#f5ead0');
  text(ctx, 'to buy it.', SHOP.x + 6, SHOP.y + 22 + 4 * SHOP.rowH + 20, 10, '#f5ead0');
}

function drawLog(ctx, state) {
  ctx.fillStyle = 'rgba(30, 26, 18, 0.72)';
  rr(ctx, 150, 636, 724, 56, 10); ctx.fill();
  state.log.slice(-3).forEach((msg, i) => {
    text(ctx, msg, 162, 650 + i * 16, 12, i === 2 ? '#fff' : '#c8bfa8');
  });
  text(ctx, 'Click a bed to use the selected tool  •  1–8 tools  •  J jobs  •  M medals  •  L journal  •  Space: harvest ripe', 512, 624, 11, '#f5ead0', 'center');
  // Speed + mute buttons, bottom right.
  ctx.fillStyle = '#f5ead0';
  rr(ctx, SPEED_RECT.x, SPEED_RECT.y, SPEED_RECT.w, SPEED_RECT.h, 7); ctx.fill();
  text(ctx, `⏩ ${state.speed}x`, SPEED_RECT.x + SPEED_RECT.w / 2, SPEED_RECT.y + 13, 12, '#2c2417', 'center', 'bold');
  ctx.fillStyle = '#f5ead0';
  rr(ctx, MUTE_RECT.x, MUTE_RECT.y, MUTE_RECT.w, MUTE_RECT.h, 7); ctx.fill();
  text(ctx, state.muted ? '🔇 Muted' : '🔊 Sound', MUTE_RECT.x + MUTE_RECT.w / 2, MUTE_RECT.y + 13, 12, '#2c2417', 'center', 'bold');
}

// ---- overlays ----

function overlay(ctx) {
  ctx.fillStyle = 'rgba(20, 24, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#4a7d3a'; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
}

export function drawTitle(ctx, state, ui) {
  overlay(ctx);
  panel(ctx, 212, 90, 600, 500);
  text(ctx, '🌻 WILLOWDALE 🌻', 512, 140, 34, '#4a7d3a', 'center', 'bold');
  text(ctx, "Mabel's Four-Season Garden", 512, 178, 18, '#2c2417', 'center');
  text(ctx, 'Plant, water, tend and harvest through Spring, Summer, Autumn', 512, 214, 14, '#5a4a3a', 'center');
  text(ctx, 'and Winter — and keep Nibbles, Bramble, Slink and Caw away', 512, 236, 14, '#5a4a3a', 'center');
  text(ctx, 'from your crops. Finish all 12 jobs before the year ends!', 512, 258, 14, '#5a4a3a', 'center');
  // Mini garden preview on the title.
  for (let i = 0; i < 4; i += 1) {
    const crop = CROPS[[0, 3, 2, 5][i]];
    drawCrop(ctx, crop, 100, 0, 332 + i * 120, 320);
  }
  text(ctx, 'Click a bed to plant • Water keeps crops growing • Ripe crops pay coins', 512, 360, 13, '#2c2417', 'center');
  text(ctx, 'Pests show their mood above their heads — net them before they eat!', 512, 384, 13, '#2c2417', 'center');
  // Buttons.
  for (const b of TITLE_BUTTONS) {
    ctx.fillStyle = '#4a7d3a';
    rr(ctx, 332, b.y, 360, 36, 10); ctx.fill();
    text(ctx, b.label, 512, b.y + 18, 15, '#fff', 'center', 'bold');
  }
  // Load a saved garden.
  text(ctx, 'or load a saved garden:', 512, 540, 11, '#5a4a3a', 'center');
  for (let s = 0; s < 3; s += 1) {
    const r = loadSlotRect(s);
    ctx.fillStyle = '#8a6a42';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    text(ctx, `Load slot ${s + 1}`, r.x + r.w / 2, r.y + r.h / 2, 12, '#fff', 'center', 'bold');
  }
}

export function drawJobs(ctx, state) {
  overlay(ctx);
  panel(ctx, 232, 70, 560, 560);
  text(ctx, '📋  Garden Jobs — Mabel\'s list', 512, 108, 20, '#4a7d3a', 'center', 'bold');
  const done = state.jobs.filter((j) => j.done).length;
  text(ctx, `${done} / 12 jobs done — finish them all to win!`, 512, 136, 13, '#2c2417', 'center');
  JOBS.forEach((job, i) => {
    const j = jobById(state, job.id);
    const y = 158 + i * 32;
    ctx.fillStyle = j.done ? '#d8f0c8' : '#f0e8d0';
    rr(ctx, 262, y, 500, 27, 7); ctx.fill();
    text(ctx, j.done ? '✓' : '○', 278, y + 14, 14, j.done ? '#4a7d3a' : '#8a8070', 'center', 'bold');
    text(ctx, job.name, 296, y + 14, 13, '#2c2417', 'left', 'bold');
    text(ctx, job.desc, 470, y + 14, 12, '#5a4a3a');
    text(ctx, `${j.progress}/${job.target}`, 740, y + 14, 12, '#2c2417', 'right');
  });
  text(ctx, 'Free Garden mode hides this list — press J or click Jobs to close.', 512, 158 + 12 * 32 + 12, 12, '#5a4a3a', 'center');
  // Save slots.
  text(ctx, '💾  Saved gardens', 512, 158 + 12 * 32 + 40, 14, '#4a7d3a', 'center', 'bold');
  for (let s = 0; s < 3; s += 1) {
    const r = saveSlotRect(s);
    ctx.fillStyle = '#4a7d3a';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    text(ctx, `Save slot ${s + 1}`, r.x + r.w / 2, r.y + r.h / 2, 12, '#fff', 'center', 'bold');
  }
}

export function drawMedals(ctx, state) {
  overlay(ctx);
  panel(ctx, 262, 110, 500, 440);
  text(ctx, '🏅  Medals', 512, 148, 22, '#4a7d3a', 'center', 'bold');
  const earned = Object.keys(state.medals).length;
  text(ctx, `${earned} / 8 medals earned`, 512, 176, 13, '#2c2417', 'center');
  MEDALS.forEach((m, i) => {
    const y = 200 + i * 38;
    const got = !!state.medals[m.id];
    ctx.fillStyle = got ? '#fff3c4' : '#f0e8d0';
    rr(ctx, 292, y, 440, 32, 8); ctx.fill();
    text(ctx, got ? '🏅' : '○', 312, y + 16, 14, '#2c2417', 'center');
    text(ctx, m.name, 336, y + 16, 13, '#2c2417', 'left', 'bold');
    text(ctx, m.desc, 480, y + 16, 12, '#5a4a3a');
  });
  text(ctx, 'Press M or click Medals to close.', 512, 200 + 8 * 38 + 12, 12, '#5a4a3a', 'center');
}

export function drawJournal(ctx, state) {
  overlay(ctx);
  panel(ctx, 232, 70, 560, 560);
  text(ctx, '📖  Day Journal — replay your year', 512, 108, 20, '#4a7d3a', 'center', 'bold');
  text(ctx, 'Every day is written down. Pick a day to see what happened.', 512, 136, 13, '#2c2417', 'center');
  state.journal.slice(-14).forEach((d, i) => {
    const y = 160 + i * 30;
    ctx.fillStyle = '#f0e8d0';
    rr(ctx, 262, y, 500, 25, 7); ctx.fill();
    text(ctx, `Day ${d.day} — ${d.season}, ${d.weather}`, 276, y + 13, 12, '#2c2417', 'left', 'bold');
    text(ctx, `🌱${d.planted}  🌾${d.harvested}  🥅${d.shooed}  🥀${d.lost}  🪙${d.coins}`, 742, y + 13, 12, '#5a4a3a', 'right');
  });
  text(ctx, 'Press L or click Journal to close.', 512, 160 + 14 * 30 + 12, 12, '#5a4a3a', 'center');
}

export function drawOver(ctx, state) {
  overlay(ctx);
  panel(ctx, 262, 180, 500, 320);
  const win = state.over === 'win';
  const end = state.over === 'season-end';
  text(ctx, win ? '🏆  MASTER GARDENER! 🏆' : end ? '🍂  The Year Is Over 🍂' : '🥀  The Garden Withered', 512, 240, 26, win ? '#4a7d3a' : '#8a4a2e', 'center', 'bold');
  text(ctx, state.overReason, 512, 284, 14, '#2c2417', 'center');
  text(ctx, `Crops harvested: ${state.stats.harvested}   •   Pests shooed: ${state.stats.shooed}`, 512, 320, 14, '#2c2417', 'center');
  text(ctx, `Coins earned: ${state.totalEarned}   •   Medals: ${Object.keys(state.medals).length} / 8`, 512, 346, 14, '#2c2417', 'center');
  text(ctx, `Jobs finished: ${state.jobs.filter((j) => j.done).length} / 12`, 512, 372, 14, '#2c2417', 'center');
  ctx.fillStyle = '#4a7d3a';
  rr(ctx, 382, 410, 260, 40, 10); ctx.fill();
  text(ctx, '↻  Play again (R)', 512, 430, 15, '#fff', 'center', 'bold');
  text(ctx, 'Press R to start a new year in Willowdale.', 512, 474, 12, '#5a4a3a', 'center');
}

// ---- main render ----

export function render(ctx, state, ui) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, state);
  // Garden ground.
  ctx.fillStyle = seasonName(state) === 'Winter' ? '#e8eef2' : '#7fae56';
  ctx.fillRect(140, 120, 744, 480);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(140, 120, 744, 10);
  // Fence + scarecrow props.
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(150, 596); ctx.lineTo(874, 596); ctx.stroke();
  for (let x = 160; x < 880; x += 36) {
    ctx.beginPath(); ctx.moveTo(x, 584); ctx.lineTo(x, 606); ctx.stroke();
  }
  if (state.scarecrow) {
    ctx.strokeStyle = '#6e4a2e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(880, 560); ctx.lineTo(880, 610); ctx.moveTo(856, 575); ctx.lineTo(904, 575); ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(880, 552, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2483d';
    ctx.beginPath(); ctx.moveTo(868, 548); ctx.lineTo(892, 548); ctx.lineTo(880, 540); ctx.closePath(); ctx.fill();
  }
  // Beds.
  for (let i = 0; i < BEDS.count; i += 1) {
    drawBed(ctx, state, i, ui.hoverBed === i);
  }
  // Mabel stands by the hovered/selected bed.
  drawMabel(ctx, ui.mabel.x, ui.mabel.y, state.selectedTool);
  // Pests on top, with their state badges.
  for (const pest of state.pests) drawPest(ctx, pest);
  // Floating +coin texts.
  for (const f of state.floats) {
    ctx.globalAlpha = Math.min(1, f.ttl);
    text(ctx, f.text, f.x, f.y, 12, f.color, 'center', 'bold');
    ctx.globalAlpha = 1;
  }
  drawHUD(ctx, state, ui);
  drawToolbar(ctx, state, ui);
  drawShop(ctx, state, ui);
  drawLog(ctx, state);
  if (ui.screen === 'title') drawTitle(ctx, state, ui);
  else if (ui.panel === 'jobs') drawJobs(ctx, state);
  else if (ui.panel === 'medals') drawMedals(ctx, state);
  else if (ui.panel === 'journal') drawJournal(ctx, state);
  if (state.over) drawOver(ctx, state);
}
