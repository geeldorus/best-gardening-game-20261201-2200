// Willowdale garden simulation: beds, crops, weather, seasons, pests, jobs,
// medals, coins, save slots and the day journal. Pure logic — no drawing here.
import {
  BEDS, CROPS, CROP_BY_ID, JOBS, MEDALS, PESTS, SEASONS, WEATHERS,
  DAY_SECONDS, DAYS_PER_SEASON, MAX_LOST_CROPS, WIN_COINS, START_COINS,
} from './config.js';
import { makeRng, pick, chance } from './random.js';
import { sfx } from './audio.js';

export const SAVE_KEY = 'willowdale-save-v1';

function emptyBed() {
  return { crop: null, growth: 0, moisture: 0.5, weed: false, fertilized: false, wither: 0 };
}

export function freshState(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    day: 1,
    timeOfDay: 0.08, // just after dawn
    weather: 'Sunny',
    coins: START_COINS,
    totalEarned: 0,
    beds: Array.from({ length: BEDS.count }, () => emptyBed()),
    pests: [],
    pestTimer: 8,
    jobs: JOBS.map((j) => ({ id: j.id, progress: 0, done: false })),
    medals: {},
    stats: { planted: 0, watered: 0, harvested: 0, shooed: 0, lost: 0, rainHarvests: 0, autumnHarvests: 0 },
    log: ['Welcome to Willowdale, Mabel! Plant your first seeds.'],
    journal: [{ day: 1, season: 'Spring', weather: 'Sunny', planted: 0, harvested: 0, shooed: 0, lost: 0, coins: START_COINS }],
    floats: [],
    scarecrow: false,
    fence: false,
    sprinkler: false,
    selectedCrop: 'tomato',
    selectedTool: 'seeds',
    owned: { seeds: true, can: true, hoe: true, net: true },
    over: null, // 'win' | 'lose' | 'season-end'
    overReason: '',
    speed: 1,
    muted: false,
  };
}

export function seasonOf(state) {
  return Math.min(3, Math.floor((state.day - 1) / DAYS_PER_SEASON));
}

export function seasonName(state) {
  return SEASONS[seasonOf(state)];
}

export function isDaytime(state) {
  return state.timeOfDay > 0.05 && state.timeOfDay < 0.8;
}

export function dayProgress(state) {
  return state.timeOfDay;
}

export function gardenHealth(state) {
  return Math.max(0, 100 - state.stats.lost * 8);
}

export function jobById(state, id) {
  return state.jobs.find((j) => j.id === id);
}

function addLog(state, msg) {
  state.log.push(msg);
  if (state.log.length > 6) state.log.shift();
}

function addFloat(state, x, y, text, color = '#ffd94d') {
  state.floats.push({ x, y, text, ttl: 1.2, color });
}

function awardMedal(state, id) {
  if (state.medals[id]) return;
  const medal = MEDALS.find((m) => m.id === id);
  if (!medal) return;
  state.medals[id] = true;
  addLog(state, `Medal earned: ${medal.name}!`);
  sfx.job();
}

function completeJob(state, id) {
  const job = jobById(state, id);
  if (!job || job.done) return;
  job.done = true;
  job.progress = JOBS.find((j) => j.id === id).target;
  state.coins += 20;
  state.totalEarned += 20;
  addLog(state, `Job done: ${JOBS.find((j) => j.id === id).name} (+20 coins)`);
  sfx.job();
  if (state.jobs.every((j) => j.done) && !state.freeMode) {
    awardMedal(state, 'master-gardener');
    endRun(state, 'win', 'Every job is done — Willowdale blooms!');
  }
}

function bumpJob(state, id, amount = 1) {
  const job = jobById(state, id);
  const def = JOBS.find((j) => j.id === id);
  if (!job || job.done) return;
  job.progress = Math.min(def.target, job.progress + amount);
  if (job.progress >= def.target) completeJob(state, id);
}

function checkCoinJob(state) {
  const job = jobById(state, 'master-gardener');
  if (job && !job.done) {
    job.progress = Math.min(WIN_COINS, state.totalEarned);
    if (job.progress >= WIN_COINS) completeJob(state, 'master-gardener');
  }
  if (state.coins >= 300) awardMedal(state, 'rich-harvest');
}

export function endRun(state, kind, reason) {
  if (state.over) return;
  state.over = kind;
  state.overReason = reason;
  if (kind === 'win') sfx.win();
  else if (kind === 'lose') sfx.lose();
}

function loseCrop(state, bedIndex, why) {
  const bed = state.beds[bedIndex];
  if (!bed.crop) return;
  const name = CROP_BY_ID[bed.crop].name;
  bed.crop = null;
  bed.growth = 0;
  bed.wither = 0;
  state.stats.lost += 1;
  state.journal[state.journal.length - 1].lost += 1;
  addLog(state, `${name} lost — ${why}`);
  sfx.bite();
  if (state.stats.lost >= MAX_LOST_CROPS && !state.freeMode) {
    endRun(state, 'lose', `${MAX_LOST_CROPS} crops lost — the garden has withered.`);
  }
}

// ---- player actions ----

export function bedPosition(index) {
  // Logical garden layout (matches render.js): 4 cols x 3 rows.
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  return { x: 300 + col * 150, y: 150 + row * 140 };
}

export function plantSeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  const crop = CROP_BY_ID[state.selectedCrop];
  if (bed.crop) return 'This bed is already planted.';
  if (bed.weed) return 'Clear the weeds with the hoe first.';
  if (state.coins < crop.seed) return `Not enough coins — ${crop.name} seeds cost ${crop.seed}.`;
  state.coins -= crop.seed;
  bed.crop = crop.id;
  bed.growth = 0;
  bed.wither = 0;
  state.stats.planted += 1;
  state.journal[state.journal.length - 1].planted += 1;
  const pos = bedPosition(bedIndex);
  addFloat(state, pos.x, pos.y - 30, `Planted ${crop.name}`, '#b8f79a');
  sfx.plant();
  awardMedal(state, 'first-sprout');
  bumpJob(state, 'first-sprout');
  return null;
}

export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  bed.moisture = 1;
  state.stats.watered += 1;
  const pos = bedPosition(bedIndex);
  addFloat(state, pos.x, pos.y - 30, 'Watered', '#7ec8f7');
  sfx.water();
  bumpJob(state, 'morning-water');
  return null;
}

export function waterAll(state) {
  for (const bed of state.beds) bed.moisture = 1;
  state.stats.watered += state.beds.length;
  sfx.water();
  bumpJob(state, 'morning-water', state.beds.length);
  addLog(state, 'The sprinkler waters every bed!');
}

export function hoeBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (bed.weed) {
    bed.weed = false;
    sfx.weed();
    return null;
  }
  if (bed.crop && bed.wither > 0.5) {
    bed.crop = null; bed.growth = 0; bed.wither = 0;
    sfx.weed();
    return null;
  }
  return 'Nothing to clear here.';
}

export function fertilizeBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed.crop) return 'Plant something first.';
  if (bed.fertilized) return 'Already fertilized today.';
  if (state.coins < 5) return 'Fertilizer costs 5 coins.';
  state.coins -= 5;
  bed.fertilized = true;
  sfx.plant();
  const pos = bedPosition(bedIndex);
  addFloat(state, pos.x, pos.y - 30, 'Fertilized x2', '#e8b93e');
  return null;
}

export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed.crop || bed.growth < 100) return 'Not ripe yet.';
  const crop = CROP_BY_ID[bed.crop];
  state.coins += crop.price;
  state.totalEarned += crop.price;
  state.stats.harvested += 1;
  state.journal[state.journal.length - 1].harvested += 1;
  const pos = bedPosition(bedIndex);
  addFloat(state, pos.x, pos.y - 30, `+${crop.price} ${crop.name}`, '#ffd94d');
  sfx.harvest();
  sfx.coin();
  if (state.weather === 'Rain') {
    state.stats.rainHarvests += 1;
    bumpJob(state, 'rain-barrel');
    awardMedal(state, 'rain-dancer');
  }
  if (seasonName(state) === 'Autumn') {
    state.stats.autumnHarvests += 1;
    bumpJob(state, 'autumn-harvest');
  }
  if (!isDaytime(state)) awardMedal(state, 'night-owl');
  if (crop.id === 'tomato') bumpJob(state, 'tomato-time');
  if (crop.id === 'carrot') bumpJob(state, 'carrot-patch');
  if (crop.id === 'pumpkin') { bumpJob(state, 'pumpkin-king'); awardMedal(state, 'pumpkin-king'); }
  if (crop.id === 'strawberry') bumpJob(state, 'berry-rush');
  if (state.stats.harvested >= 10) awardMedal(state, 'green-thumb');
  checkCoinJob(state);
  bed.crop = null;
  bed.growth = 0;
  bed.fertilized = false;
  bed.wither = 0;
  return null;
}

export function buyTool(state, toolId) {
  const def = { sprinkler: 60, fertilizer: 25, scarecrow: 40, fence: 50 }[toolId];
  if (def === undefined) return 'That tool is free.';
  if (state.owned[toolId]) return 'Already owned.';
  if (state.coins < def) return `Not enough coins — costs ${def}.`;
  state.coins -= def;
  state.owned[toolId] = true;
  if (toolId === 'scarecrow') state.scarecrow = true;
  if (toolId === 'fence') state.fence = true;
  if (toolId === 'sprinkler') state.sprinkler = true;
  addLog(state, `Bought ${toolId}!`);
  sfx.coin();
  return null;
}

// ---- pests ----

function spawnPest(state) {
  const night = !isDaytime(state);
  const types = ['rabbit', 'aphid', 'slug', 'crow'].filter((t) => {
    const def = PESTS[t];
    if (t === 'rabbit' && state.fence) return false;
    if (t === 'crow' && state.scarecrow) return false;
    if (def.activeAtNight !== night && state.rng() < 0.7) return false;
    return true;
  });
  if (types.length === 0) return;
  const type = pick(state.rng, types);
  const planted = state.beds.map((b, i) => (b.crop ? i : -1)).filter((i) => i >= 0);
  if (planted.length === 0 && type !== 'aphid') return;
  const target = planted.length > 0 ? pick(state.rng, planted) : 0;
  const pos = bedPosition(target);
  const fromLeft = state.rng() < 0.5;
  state.pests.push({
    type, stateIdx: 0, stateT: 0,
    x: fromLeft ? 60 : 964, y: pos.y + 20,
    target, progress: 0, fromLeft,
  });
  const def = PESTS[type];
  addLog(state, `${def.name} appears! (${def.states[0]})`);
  sfx.pest();
}

function pestStateName(pest) {
  return PESTS[pest.type].states[pest.stateIdx];
}

function stepPest(state, pest, dt) {
  const def = PESTS[pest.type];
  const pos = bedPosition(pest.target);
  pest.stateT += dt;
  const stateName = pestStateName(pest);
  const moveToward = (tx, ty, speed) => {
    const dx = tx - pest.x;
    const dy = ty - pest.y;
    const d = Math.hypot(dx, dy) || 1;
    const stepLen = Math.min(d, speed * dt);
    pest.x += (dx / d) * stepLen;
    pest.y += (dy / d) * stepLen;
  };

  if (pest.type === 'rabbit') {
    if (stateName === 'SNEAK') { moveToward(pos.x, pos.y + 10, def.speed); if (pest.stateT > 3) { pest.stateIdx = 1; pest.stateT = 0; } }
    else if (stateName === 'NIBBLE') {
      pest.progress += dt;
      if (pest.progress > 4) { loseCrop(state, pest.target, 'Nibbles ate it'); pest.stateIdx = 2; pest.stateT = 0; }
    } else if (stateName === 'BOLT') { moveToward(pest.fromLeft ? 40 : 984, pest.y, 160); if (pest.stateT > 1.5) pest.gone = true; }
    else if (stateName === 'HIDE') { if (pest.stateT > 2) { pest.stateIdx = 0; pest.stateT = 0; } }
  } else if (pest.type === 'aphid') {
    if (stateName === 'GRAZE') { moveToward(pos.x, pos.y - 40, def.speed); if (pest.stateT > 2) { pest.stateIdx = 1; pest.stateT = 0; } }
    else if (stateName === 'SWARM') { pest.x += Math.sin(pest.stateT * 6) * 20 * dt; if (pest.stateT > 2) { pest.stateIdx = 2; pest.stateT = 0; } }
    else if (stateName === 'DRAIN') {
      const bed = state.beds[pest.target];
      if (bed.crop) bed.growth = Math.max(0, bed.growth - 9 * dt);
      if (pest.stateT > 5) { pest.stateIdx = 3; pest.stateT = 0; }
    } else if (stateName === 'FLEE') { pest.y -= 120 * dt; if (pest.stateT > 1.2) pest.gone = true; }
  } else if (pest.type === 'slug') {
    if (stateName === 'CRAWL') { moveToward(pos.x, pos.y + 10, def.speed); if (pest.stateT > 4) { pest.stateIdx = 1; pest.stateT = 0; } }
    else if (stateName === 'MUNCH') {
      pest.progress += dt;
      if (pest.progress > 4) { loseCrop(state, pest.target, 'Slink munched it'); pest.stateIdx = 2; pest.stateT = 0; }
    } else if (stateName === 'CURL') { if (pest.stateT > 2) { pest.stateIdx = 3; pest.stateT = 0; } }
    else if (stateName === 'RETREAT') { moveToward(pest.fromLeft ? 40 : 984, pest.y, 30); if (pest.stateT > 3) pest.gone = true; }
  } else if (pest.type === 'crow') {
    if (stateName === 'CIRCLE') { pest.x = pos.x + Math.cos(pest.stateT * 1.5) * 120; pest.y = pos.y - 110 + Math.sin(pest.stateT * 3) * 12; if (pest.stateT > 3) { pest.stateIdx = 1; pest.stateT = 0; } }
    else if (stateName === 'SWOOP') { moveToward(pos.x, pos.y - 10, def.speed * 2.4); if (pest.stateT > 1) { pest.stateIdx = 2; pest.stateT = 0; } }
    else if (stateName === 'PECK') {
      const bed = state.beds[pest.target];
      pest.progress += dt;
      if (bed.crop && bed.growth >= 100 && pest.progress > 2.5) { loseCrop(state, pest.target, 'Caw stole it'); pest.stateIdx = 3; pest.stateT = 0; }
      else if (pest.progress > 2.5) { pest.stateIdx = 3; pest.stateT = 0; }
    } else if (stateName === 'FLEE') { pest.y -= 160 * dt; pest.x += (pest.fromLeft ? -1 : 1) * 60 * dt; if (pest.stateT > 1.2) pest.gone = true; }
  }
}

// Clicking a pest with the net. Returns a message for the player.
export function shooPest(state, pest) {
  const def = PESTS[pest.type];
  if (pest.type === 'slug' && pestStateName(pest) === 'CURL') {
    addLog(state, 'Slink is curled up tight — the net bounces off!');
    return 'curled';
  }
  if (pest.type === 'rabbit' && pestStateName(pest) === 'SNEAK') {
    // A near miss startles it into hiding instead of fleeing.
    if (state.rng() < 0.4) {
      pest.stateIdx = 3; pest.stateT = 0;
      addLog(state, 'Nibbles ducks down and HIDES!');
      return 'hidden';
    }
  }
  state.pests = state.pests.filter((p) => p !== pest);
  state.stats.shooed += 1;
  state.journal[state.journal.length - 1].shooed += 1;
  state.coins += 2;
  state.totalEarned += 2;
  sfx.shoo();
  addLog(state, `${def.name} shooed away! (+2 coins)`);
  if (pest.type === 'aphid') bumpJob(state, 'aphid-patrol');
  if (pest.type === 'rabbit') bumpJob(state, 'rabbit-fence');
  if (pest.type === 'slug') bumpJob(state, 'slug-hunt');
  if (state.stats.shooed >= 10) awardMedal(state, 'pest-patrol');
  checkCoinJob(state);
  return 'shooed';
}

// ---- weather, seasons, days ----

function rollWeather(state) {
  const season = seasonName(state);
  const r = state.rng();
  let weather;
  if (season === 'Spring') weather = r < 0.35 ? 'Rain' : r < 0.55 ? 'Cloudy' : r < 0.65 ? 'Storm' : 'Sunny';
  else if (season === 'Summer') weather = r < 0.6 ? 'Sunny' : r < 0.8 ? 'Cloudy' : r < 0.92 ? 'Rain' : 'Storm';
  else if (season === 'Autumn') weather = r < 0.4 ? 'Cloudy' : r < 0.65 ? 'Rain' : r < 0.75 ? 'Storm' : 'Sunny';
  else weather = r < 0.45 ? 'Snow' : r < 0.7 ? 'Cloudy' : 'Sunny';
  state.weather = weather;
  if (weather === 'Storm') sfx.thunder();
  if (weather === 'Rain') sfx.rain();
  return weather;
}

function newDay(state) {
  state.day += 1;
  state.timeOfDay = 0.05;
  if (state.day > DAYS_PER_SEASON * 4) {
    endRun(state, 'season-end', `The year is over — ${state.stats.harvested} crops harvested, ${state.coins} coins earned.`);
    return;
  }
  const weather = rollWeather(state);
  state.journal.push({ day: state.day, season: seasonName(state), weather, planted: 0, harvested: 0, shooed: 0, lost: 0, coins: state.coins });
  addLog(state, `Day ${state.day} — ${seasonName(state)}, ${weather}.`);
  // Weeds sprout overnight on empty beds.
  for (const bed of state.beds) {
    if (!bed.crop && chance(state.rng, 0.18)) bed.weed = true;
    bed.fertilized = false;
  }
  // A storm snaps a random crop.
  if (weather === 'Storm') {
    const planted = state.beds.map((b, i) => (b.crop ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0 && chance(state.rng, 0.5)) {
      loseCrop(state, pick(state.rng, planted), 'the storm snapped it');
    }
  }
  saveAutosave(state);
}

export function stepWorld(state, dt) {
  if (state.over) return;
  const scaled = dt * state.speed;
  state.timeOfDay += scaled / DAY_SECONDS;
  if (state.timeOfDay >= 1) {
    state.timeOfDay -= 1;
    newDay(state);
    if (state.over) return;
  }

  const day = isDaytime(state);
  const sunF = day ? 1 : 0.35;
  const weatherF = state.weather === 'Cloudy' ? 0.85 : state.weather === 'Rain' ? 0.75 : state.weather === 'Storm' ? 0.6 : state.weather === 'Snow' ? 0.4 : 1;
  const seasonIdx = seasonOf(state);

  for (const bed of state.beds) {
    // Moisture: rain soaks, sun dries.
    if (state.weather === 'Rain') bed.moisture = Math.min(1, bed.moisture + 0.25 * scaled);
    else if (state.weather === 'Storm') bed.moisture = Math.min(1, bed.moisture + 0.15 * scaled);
    else bed.moisture = Math.max(0, bed.moisture - (state.weather === 'Sunny' ? 0.03 : 0.018) * scaled);

    if (!bed.crop) continue;
    const crop = CROP_BY_ID[bed.crop];
    if (!crop.seasons.includes(seasonIdx)) {
      bed.wither += 0.02 * scaled;
      if (bed.wither >= 1) loseCrop(state, state.beds.indexOf(bed), 'it cannot grow in this season');
      continue;
    }
    const waterF = bed.moisture > 0.25 ? 1 : 0.3;
    const weedF = bed.weed ? 0.5 : 1;
    const fertF = bed.fertilized ? 2 : 1;
    if (bed.growth < 100) {
      bed.growth = Math.min(100, bed.growth + (100 / crop.grow) * waterF * sunF * weatherF * weedF * fertF * scaled);
    }
  }

  // Pests.
  state.pestTimer -= scaled;
  const plantedCount = state.beds.filter((b) => b.crop).length;
  if (state.pestTimer <= 0 && state.pests.length < 4 && plantedCount > 0) {
    spawnPest(state);
    state.pestTimer = 9 + state.rng() * 8;
  }
  for (const pest of [...state.pests]) stepPest(state, pest, scaled);
  state.pests = state.pests.filter((p) => !p.gone);

  // Floating texts fade.
  for (const f of state.floats) { f.ttl -= dt; f.y -= 18 * dt; }
  state.floats = state.floats.filter((f) => f.ttl > 0);
}

// ---- save / load ----

function serialize(state) {
  return JSON.stringify({
    day: state.day, timeOfDay: state.timeOfDay, weather: state.weather,
    coins: state.coins, totalEarned: state.totalEarned,
    beds: state.beds, jobs: state.jobs, medals: state.medals, stats: state.stats,
    journal: state.journal, scarecrow: state.scarecrow, fence: state.fence,
    sprinkler: state.sprinkler, owned: state.owned, seed: state.seed,
  });
}

export function saveGame(state, slot) {
  try {
    const saves = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    saves[`slot${slot}`] = { savedAt: new Date().toISOString(), data: serialize(state) };
    localStorage.setItem(SAVE_KEY, JSON.stringify(saves));
    return true;
  } catch { return false; }
}

export function loadGame(state, slot) {
  try {
    const saves = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    const entry = saves[`slot${slot}`];
    if (!entry) return null;
    const d = JSON.parse(entry.data);
    Object.assign(state, {
      day: d.day, timeOfDay: d.timeOfDay, weather: d.weather,
      coins: d.coins, totalEarned: d.totalEarned, beds: d.beds,
      jobs: d.jobs, medals: d.medals, stats: d.stats, journal: d.journal,
      scarecrow: d.scarecrow, fence: d.fence, sprinkler: d.sprinkler,
      owned: d.owned, seed: d.seed,
    });
    state.pests = [];
    state.over = null;
    state.log = [`Loaded saved garden (Day ${d.day}).`];
    return entry;
  } catch { return null; }
}

export function listSaves() {
  try {
    const saves = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    return [0, 1, 2].map((i) => saves[`slot${i}`] ? { slot: i, savedAt: saves[`slot${i}`].savedAt } : null);
  } catch { return [null, null, null]; }
}

function saveAutosave(state) {
  try { localStorage.setItem(`${SAVE_KEY}-auto`, serialize(state)); } catch { /* storage unavailable */ }
}

export function hasAutosave() {
  try { return !!localStorage.getItem(`${SAVE_KEY}-auto`); } catch { return false; }
}

export function loadAutosave(state) {
  try {
    const raw = localStorage.getItem(`${SAVE_KEY}-auto`);
    if (!raw) return false;
    const d = JSON.parse(raw);
    Object.assign(state, {
      day: d.day, timeOfDay: d.timeOfDay, weather: d.weather,
      coins: d.coins, totalEarned: d.totalEarned, beds: d.beds,
      jobs: d.jobs, medals: d.medals, stats: d.stats, journal: d.journal,
      scarecrow: d.scarecrow, fence: d.fence, sprinkler: d.sprinkler,
      owned: d.owned, seed: d.seed,
    });
    state.pests = [];
    state.over = null;
    state.log = [`Welcome back! Autosave from Day ${d.day}.`];
    return true;
  } catch { return false; }
}

// Test hook for the play-test: mark one job complete through the real
// completion path (bonus coins, medal check, win check).
export function debugCompleteJob(state, id) {
  const job = jobById(state, id);
  const def = JOBS.find((j) => j.id === id);
  if (!job || !def || job.done) return;
  job.progress = def.target;
  completeJob(state, id);
}
