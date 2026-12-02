// Deterministic screenshot scenes behind ?shot=cover|jobs|pests|title.
// Each one plays the real rules forward from a fresh seeded world with a
// simple gardener autopilot (plant, water, harvest, net pests), so every
// frame is what real play looks like and the same seed gives the same frame.
import { CROPS, PESTS } from './config.js';
import {
  freshState, stepWorld, plantSeed, waterBed, harvestBed, shooPest,
  seasonName, bedPosition,
} from './world.js';

const SAMPLE = 1 / 30;

/** The autopilot: plant the cheapest in-season crop on empty beds, water dry
 *  beds, harvest ripe ones, and net any pest it can reach. */
function autopilot(state) {
  const seasonIdx = ['Spring', 'Summer', 'Autumn', 'Winter'].indexOf(seasonName(state));
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    if (bed.crop && bed.growth >= 100) { harvestBed(state, i); continue; }
    if (bed.weed) continue;
    if (!bed.crop) {
      const inSeason = CROPS.filter((c) => c.seasons.includes(seasonIdx) && state.coins >= c.seed);
      if (inSeason.length > 0) {
        state.selectedCrop = inSeason[Math.floor(state.rng() * inSeason.length)].id;
        plantSeed(state, i);
      }
      continue;
    }
    if (bed.moisture < 0.5) waterBed(state, i);
  }
  for (const pest of [...state.pests]) {
    if (PESTS[pest.type].states[pest.stateIdx] !== 'CURL') shooPest(state, pest);
  }
}

/** Run the world forward `seconds` with the autopilot acting each second. */
function simulate(state, seconds) {
  const steps = Math.round(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(state, SAMPLE);
    if (state.over) break;
    if (i % 30 === 0) autopilot(state);
  }
}

/**
 * Stage the named scene on a fresh world and return the UI the renderer
 * should show over it: { screen, panel, mabel }.
 *  - cover: a full summer garden in bloom, pests mid-raid, jobs half done.
 *  - jobs: the job board open over a busy spring garden.
 *  - pests: night in autumn, three named pests showing their states.
 *  - title: the title screen over a fresh spring morning.
 */
export function stageShot(name, seed) {
  const state = freshState(seed);
  if (name === 'title') {
    return { state, ui: { screen: 'title', panel: null, hoverBed: -1, mabel: { x: 500, y: 560 } } };
  }
  if (name === 'jobs') {
    simulate(state, 55);
    return { state, ui: { screen: 'play', panel: 'jobs', hoverBed: 2, mabel: { x: 430, y: 300 } } };
  }
  if (name === 'pests') {
    // Fast-forward to autumn, then pin night after the sim (simulating rolls
    // days and weather, so the night is set last to survive it).
    state.day = 11; // Autumn
    simulate(state, 40);
    state.day = 12;
    state.timeOfDay = 0.88; // deep night: slugs out, moon up
    state.weather = 'Cloudy';
    // Force one of each pest in a readable state for the shot.
    const spots = [1, 5, 9];
    const types = ['rabbit', 'slug', 'crow'];
    types.forEach((type, k) => {
      const pos = bedPosition(spots[k]);
      state.pests.push({
        type, stateIdx: 1, stateT: 1.2,
        x: pos.x - 20, y: pos.y + 10,
        target: spots[k], progress: 1.5, fromLeft: true,
      });
    });
    return { state, ui: { screen: 'play', panel: null, hoverBed: 5, mabel: { x: 430, y: 585 } } };
  }
  // cover: summer, full growth, weather visible, jobs progressing.
  state.day = 8; // Summer
  state.timeOfDay = 0.35; // midday sun
  state.weather = 'Sunny';
  simulate(state, 70);
  state.coins = 214;
  // A crow circling and a rabbit sneaking in, for life.
  const crowPos = bedPosition(3);
  state.pests.push({ type: 'crow', stateIdx: 0, stateT: 1.0, x: crowPos.x, y: crowPos.y + 60, target: 3, progress: 0, fromLeft: true });
  const rabbitPos = bedPosition(8);
  state.pests.push({ type: 'rabbit', stateIdx: 0, stateT: 1.0, x: rabbitPos.x - 60, y: rabbitPos.y + 10, target: 8, progress: 0, fromLeft: true });
  return { state, ui: { screen: 'play', panel: null, hoverBed: 6, mabel: { x: 500, y: 585 } } };
}
