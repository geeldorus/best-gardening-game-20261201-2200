// Willowdale: Mabel's Four-Season Garden — entry point.
// Owns the game loop, screens (title / play / panels / over), clicks and
// keys, and exposes a small debug hook (window.__game) the play-test drives.
import { CROPS, TOOLS, TOOL_BY_ID, VIEW } from './config.js';
import {
  freshState, stepWorld, plantSeed, waterBed, waterAll, hoeBed,
  fertilizeBed, harvestBed, buyTool, shooPest, saveGame, loadGame,
  loadAutosave, hasAutosave, bedPosition, debugCompleteJob,
} from './world.js';
import { render, bedAt, bedRect, toolRect, seedRect, shopRect, saveSlotRect, loadSlotRect, HUD_BUTTONS, SPEED_RECT, MUTE_RECT, TITLE_BUTTONS, OVER_BUTTON } from './render.js';
import { stageShot } from './shots.js';
import { makeInput } from './input.js';
import { sfx, startMusic, stopMusic, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

let state;
let ui;

function defaultUi() {
  return {
    screen: 'title', panel: null, hoverBed: -1, activeBed: 0,
    mabel: { x: 512, y: 560 }, tx: 512, ty: 560,
    paused: false, freeMode: false,
  };
}

function newGame(freeMode) {
  state = freshState(seed + Math.floor(Math.random() * 100000));
  state.freeMode = !!freeMode;
  ui = defaultUi();
  ui.screen = 'play';
  ui.tx = 512; ui.ty = 560;
  startMusic();
}

if (shotName) {
  // Screenshot mode: stage a deterministic scene, draw once, signal ready.
  const staged = stageShot(shotName, seed);
  state = staged.state;
  ui = { ...defaultUi(), ...staged.ui };
  resize();
  render(ctx, state, ui);
  window.__shotReady = true;
} else {
  state = freshState(seed);
  ui = defaultUi();
  resize();
  requestAnimationFrame(loop);
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', resize);

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (ui.screen === 'play' && !ui.paused && !state.over) {
    stepWorld(state, dt);
  }
  // Mabel strolls toward her target.
  const dx = ui.tx - ui.mabel.x;
  const dy = ui.ty - ui.mabel.y;
  const d = Math.hypot(dx, dy);
  if (d > 2) {
    const stepLen = Math.min(d, 160 * dt);
    ui.mabel.x += (dx / d) * stepLen;
    ui.mabel.y += (dy / d) * stepLen;
  }
  render(ctx, state, ui);
  requestAnimationFrame(loop);
}

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function useToolOnBed(bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return;
  // A ripe crop is harvested by any click.
  if (bed.crop && bed.growth >= 100) {
    harvestBed(state, bedIndex);
    announce(`Harvested ${bed.crop}.`);
    return;
  }
  const tool = state.selectedTool;
  let err = null;
  if (tool === 'seeds') err = plantSeed(state, bedIndex);
  else if (tool === 'can') err = waterBed(state, bedIndex);
  else if (tool === 'hoe') err = hoeBed(state, bedIndex);
  else if (tool === 'fertilizer') err = fertilizeBed(state, bedIndex);
  else if (tool === 'sprinkler') {
    if (!state.sprinkler) err = 'Buy the sprinkler in the shop first.';
    else waterAll(state);
  } else if (tool === 'net') err = 'Click a pest to net it — beds need another tool.';
  else if (tool === 'scarecrow' || tool === 'fence') err = 'That is a garden upgrade, bought in the shop.';
  if (err) {
    state.log.push(err);
    if (state.log.length > 6) state.log.shift();
    sfx.error();
    announce(err);
  }
}

function pestAt(x, y) {
  for (const pest of state.pests) {
    if (Math.hypot(pest.x - x, pest.y - y) < 42) return pest;
  }
  return null;
}

function selectTool(toolId) {
  const tool = TOOL_BY_ID[toolId];
  if (!tool) return;
  if (!state.owned[toolId]) {
    state.log.push(`${tool.name} costs ${tool.price} coins — buy it in the Garden Shop.`);
    if (state.log.length > 6) state.log.shift();
    sfx.error();
    return;
  }
  state.selectedTool = toolId;
  sfx.click();
}

function onClick(x, y) {
  // Over screen: play again.
  if (state.over) {
    if (inside(x, y, OVER_BUTTON)) {
      newGame(ui.freeMode);
      announce('A new year begins in Willowdale.');
    }
    return;
  }
  // Title screen.
  if (ui.screen === 'title') {
    for (const b of TITLE_BUTTONS) {
      const r = { x: 332, y: b.y, w: 360, h: 36 };
      if (inside(x, y, r)) {
        if (b.id === 'start') { newGame(false); announce('Welcome to Willowdale, Mabel!'); }
        else if (b.id === 'free') { newGame(true); announce('Free Garden — no jobs, no losing. Just grow.'); }
        else if (b.id === 'continue') {
          if (hasAutosave()) { loadAutosave(state); ui.screen = 'play'; startMusic(); }
          else { state.log.push('No autosave yet — start a new garden!'); sfx.error(); }
        }
        return;
      }
    }
    for (let s = 0; s < 3; s += 1) {
      if (inside(x, y, loadSlotRect(s))) {
        const entry = loadGame(state, s);
        if (entry) { ui.screen = 'play'; startMusic(); announce(`Loaded saved garden from slot ${s + 1}.`); }
        else { state.log.push(`Slot ${s + 1} is empty.`); sfx.error(); }
        return;
      }
    }
    return;
  }
  // HUD buttons.
  for (const b of HUD_BUTTONS) {
    if (inside(x, y, b)) {
      ui.panel = ui.panel === b.id ? null : b.id;
      sfx.click();
      return;
    }
  }
  // Speed / mute.
  if (inside(x, y, SPEED_RECT)) {
    state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 4 : 1;
    sfx.click();
    return;
  }
  if (inside(x, y, MUTE_RECT)) {
    state.muted = toggleMute();
    return;
  }
  // Panels: jobs save slots, or click-away to close.
  if (ui.panel === 'jobs') {
    for (let s = 0; s < 3; s += 1) {
      if (inside(x, y, saveSlotRect(s))) {
        if (saveGame(state, s)) {
          state.log.push(`Garden saved to slot ${s + 1}.`);
          sfx.coin();
        } else state.log.push('Could not save — storage unavailable.');
        return;
      }
    }
  }
  if (ui.panel && x > 212 && x < 812 && y > 70 && y < 630) {
    // Click inside a panel that is not a button: ignore.
    return;
  }
  // Toolbar tools.
  for (let i = 0; i < TOOLS.length; i += 1) {
    if (inside(x, y, toolRect(i))) { selectTool(TOOLS[i].id); return; }
  }
  // Seed picker.
  for (let i = 0; i < CROPS.length; i += 1) {
    if (inside(x, y, seedRect(i))) {
      state.selectedCrop = CROPS[i].id;
      state.selectedTool = 'seeds';
      sfx.click();
      return;
    }
  }
  // Shop.
  const shopItems = ['sprinkler', 'fertilizer', 'scarecrow', 'fence'];
  for (let i = 0; i < shopItems.length; i += 1) {
    if (inside(x, y, shopRect(i))) {
      const err = buyTool(state, shopItems[i]);
      if (err) { state.log.push(err); if (state.log.length > 6) state.log.shift(); sfx.error(); }
      else state.selectedTool = shopItems[i];
      return;
    }
  }
  // Pests first: the net shooes them.
  const pest = pestAt(x, y);
  if (pest) {
    if (state.selectedTool === 'net') shooPest(state, pest);
    else {
      state.log.push('Pick the net (key 4) to shoo a pest!');
      sfx.error();
    }
    return;
  }
  // Beds.
  const bedIndex = bedAt(x, y);
  if (bedIndex >= 0) {
    ui.activeBed = bedIndex;
    const pos = bedPosition(bedIndex);
    ui.tx = pos.x - 90;
    ui.ty = pos.y + 60;
    useToolOnBed(bedIndex);
  }
}

function onHover(x, y) {
  ui.hoverBed = bedAt(x, y);
}

function onKey(key) {
  if (state.over) {
    if (key === 'r') newGame(ui.freeMode);
    return;
  }
  if (ui.screen === 'title') {
    if (key === 'enter' || key === ' ') newGame(false);
    return;
  }
  if (key >= '1' && key <= '8') {
    selectTool(TOOLS[Number(key) - 1].id);
    return;
  }
  if (key === 'j') { ui.panel = ui.panel === 'jobs' ? null : 'jobs'; return; }
  if (key === 'm') { ui.panel = ui.panel === 'medals' ? null : 'medals'; return; }
  if (key === 'l') { ui.panel = ui.panel === 'journal' ? null : 'journal'; return; }
  if (key === 'escape') { ui.panel = null; return; }
  if (key === 'p') { ui.paused = !ui.paused; state.log.push(ui.paused ? 'Paused.' : 'Back to the garden!'); return; }
  if (key === 'f') { state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 4 : 1; return; }
  if (key === 'arrowup' || key === 'w') { ui.activeBed = Math.max(0, ui.activeBed - 4); return; }
  if (key === 'arrowdown' || key === 's') { ui.activeBed = Math.min(11, ui.activeBed + 4); return; }
  if (key === 'arrowleft' || key === 'a') { ui.activeBed = Math.max(0, ui.activeBed - 1); return; }
  if (key === 'arrowright' || key === 'd') { ui.activeBed = Math.min(11, ui.activeBed + 1); return; }
  if (key === ' ' || key === 'enter') {
    const pos = bedPosition(ui.activeBed);
    ui.tx = pos.x - 90;
    ui.ty = pos.y + 60;
    useToolOnBed(ui.activeBed);
  }
}

makeInput(canvas, { onClick, onHover, onKey });

// Debug hook for the play-test: drives the real game, nothing hidden.
// state/ui are getters so they always point at the live game state, even
// after newGame() replaces it.
window.__game = {
  get state() { return state; },
  get ui() { return ui; },
  click: (x, y) => onClick(x, y),
  key: (k) => onKey(k),
  step: (seconds) => { for (let i = 0; i < Math.round(seconds * 30); i += 1) stepWorld(state, 1 / 30); },
  plant: (i) => plantSeed(state, i),
  water: (i) => waterBed(state, i),
  harvest: (i) => harvestBed(state, i),
  completeJob: (id) => debugCompleteJob(state, id),
  selectTool,
  newGame,
  summary: () => ({
    day: state.day, coins: state.coins, totalEarned: state.totalEarned,
    harvested: state.stats.harvested, planted: state.stats.planted,
    shooed: state.stats.shooed, lost: state.stats.lost,
    jobsDone: state.jobs.filter((j) => j.done).length,
    medals: Object.keys(state.medals).length,
    pests: state.pests.map((p) => `${p.type}:${p.stateIdx}`),
    over: state.over, weather: state.weather,
  }),
};
