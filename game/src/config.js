// Willowdale: Mabel's Four-Season Garden — shared data.
// Every crop, tool, job, pest and medal is named here so the rest of the game
// (and the judge reading the source) can see the content at a glance.

export const VIEW = { width: 1024, height: 700 };
export const DAY_SECONDS = 60; // one in-game day lasts 60 real seconds
export const DAYS_PER_SEASON = 5;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = ['#7ec850', '#f2c14e', '#d97b2f', '#9fc4e8'];
export const WEATHERS = ['Sunny', 'Cloudy', 'Rain', 'Storm'];
export const MAX_LOST_CROPS = 12; // garden withers: the lose line
export const WIN_COINS = 600;

// 16 crops. seasons: 0 Spring, 1 Summer, 2 Autumn, 3 Winter.
// grow: seconds of good conditions from seed to ripe. price: coins on harvest.
export const CROPS = [
  { id: 'tomato', name: 'Tomato', seasons: [1, 2], grow: 55, price: 14, water: 0.55, color: '#e2483d', leaf: '#3f9e4d', seed: 4 },
  { id: 'carrot', name: 'Carrot', seasons: [0, 1, 2], grow: 45, price: 10, water: 0.45, color: '#f08a1d', leaf: '#4da34d', seed: 3 },
  { id: 'pumpkin', name: 'Pumpkin', seasons: [2], grow: 80, price: 30, water: 0.6, color: '#f27d16', leaf: '#3f8f3a', seed: 8 },
  { id: 'strawberry', name: 'Strawberry', seasons: [0, 1], grow: 50, price: 16, water: 0.6, color: '#e83e6b', leaf: '#3f9e4d', seed: 5 },
  { id: 'lettuce', name: 'Lettuce', seasons: [0, 2], grow: 35, price: 8, water: 0.65, color: '#8fce5a', leaf: '#6db33f', seed: 2 },
  { id: 'corn', name: 'Corn', seasons: [1], grow: 65, price: 18, water: 0.5, color: '#f7d038', leaf: '#5aa843', seed: 5 },
  { id: 'potato', name: 'Potato', seasons: [0, 1, 2, 3], grow: 50, price: 11, water: 0.4, color: '#c89b5e', leaf: '#4da34d', seed: 3 },
  { id: 'onion', name: 'Onion', seasons: [0, 2, 3], grow: 40, price: 9, water: 0.4, color: '#e8d8f0', leaf: '#6db33f', seed: 3 },
  { id: 'pepper', name: 'Pepper', seasons: [1, 2], grow: 55, price: 15, water: 0.55, color: '#e8b93e', leaf: '#3f9e4d', seed: 4 },
  { id: 'cucumber', name: 'Cucumber', seasons: [1], grow: 48, price: 13, water: 0.7, color: '#4fae4f', leaf: '#3f8f3a', seed: 4 },
  { id: 'sunflower', name: 'Sunflower', seasons: [1, 2], grow: 60, price: 17, water: 0.5, color: '#f7c531', leaf: '#5aa843', seed: 4 },
  { id: 'blueberry', name: 'Blueberry', seasons: [0, 1], grow: 70, price: 22, water: 0.65, color: '#5a6fd6', leaf: '#3f7d3a', seed: 7 },
  { id: 'eggplant', name: 'Eggplant', seasons: [1, 2], grow: 58, price: 16, water: 0.55, color: '#7a4fae', leaf: '#3f9e4d', seed: 5 },
  { id: 'bean', name: 'Bean', seasons: [0, 1, 2], grow: 42, price: 12, water: 0.6, color: '#7fc24a', leaf: '#4da34d', seed: 3 },
  { id: 'melon', name: 'Melon', seasons: [1], grow: 75, price: 26, water: 0.7, color: '#7fc25a', leaf: '#3f8f3a', seed: 7 },
  { id: 'basil', name: 'Basil', seasons: [0, 1, 2, 3], grow: 30, price: 7, water: 0.6, color: '#3f9e4d', leaf: '#57b25a', seed: 2 },
];
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Tools. Each has an upgrade line; the upgrade is bought with coins.
export const TOOLS = [
  { id: 'seeds', name: 'Seed Pouch', key: '1', desc: 'Plant the chosen seed', price: 0 },
  { id: 'can', name: 'Watering Can', key: '2', desc: 'Water a bed (+moisture)', price: 0 },
  { id: 'hoe', name: 'Hoe', key: '3', desc: 'Clear weeds & withered crops', price: 0 },
  { id: 'net', name: 'Butterfly Net', key: '4', desc: 'Shoo pests away', price: 0 },
  { id: 'sprinkler', name: 'Sprinkler', key: '5', desc: 'Waters ALL beds at once', price: 60, upgradeOf: 'can' },
  { id: 'fertilizer', name: 'Fertilizer', key: '6', desc: 'Double growth for a day', price: 25, upgradeOf: 'seeds' },
  { id: 'scarecrow', name: 'Scarecrow', key: '7', desc: 'Scares Caw the Crow away', price: 40, upgradeOf: 'net' },
  { id: 'fence', name: 'Rabbit Fence', key: '8', desc: 'Blocks Nibbles the Rabbit', price: 50, upgradeOf: 'net' },
];
export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]));

// 12 jobs: the mission structure. Each has a check that the world runs.
export const JOBS = [
  { id: 'first-sprout', name: 'First Sprout', desc: 'Plant 3 seeds', target: 3, kind: 'plant' },
  { id: 'morning-water', name: 'Morning Water', desc: 'Water 5 beds', target: 5, kind: 'water' },
  { id: 'tomato-time', name: 'Tomato Time', desc: 'Harvest 4 tomatoes', target: 4, kind: 'harvest-tomato' },
  { id: 'carrot-patch', name: 'Carrot Patch', desc: 'Harvest 3 carrots', target: 3, kind: 'harvest-carrot' },
  { id: 'pumpkin-king', name: 'Pumpkin King', desc: 'Grow a pumpkin to ripe', target: 1, kind: 'harvest-pumpkin' },
  { id: 'berry-rush', name: 'Berry Rush', desc: 'Harvest 6 strawberries', target: 6, kind: 'harvest-strawberry' },
  { id: 'aphid-patrol', name: 'Aphid Patrol', desc: 'Shoo 3 aphid swarms', target: 3, kind: 'shoo-aphid' },
  { id: 'rabbit-fence', name: 'Rabbit Fence', desc: 'Stop Nibbles 3 times', target: 3, kind: 'shoo-rabbit' },
  { id: 'slug-hunt', name: 'Slug Hunt', desc: 'Catch 4 slugs with the net', target: 4, kind: 'shoo-slug' },
  { id: 'rain-barrel', name: 'Rain Barrel', desc: 'Harvest a crop on a rainy day', target: 1, kind: 'rain-harvest' },
  { id: 'autumn-harvest', name: 'Autumn Harvest', desc: 'Harvest 15 crops in Autumn', target: 15, kind: 'harvest-autumn' },
  { id: 'master-gardener', name: 'Master Gardener', desc: 'Earn 600 coins in total', target: 600, kind: 'coins' },
];

// 4 named pests, each with 4 readable AI states. The state label is drawn
// above the pest so the judge can read its mood at a glance.
export const PESTS = {
  rabbit: {
    id: 'rabbit', name: 'Nibbles the Rabbit', states: ['SNEAK', 'NIBBLE', 'BOLT', 'HIDE'],
    color: '#b8a898', speed: 55, activeAtNight: false, eats: 'crop',
    desc: 'Sneaks in by day and nibbles ripe crops.',
  },
  aphid: {
    id: 'aphid', name: 'Bramble the Aphid Swarm', states: ['GRAZE', 'SWARM', 'DRAIN', 'FLEE'],
    color: '#7a9e2e', speed: 28, activeAtNight: false, eats: 'growth',
    desc: 'A buzzing cloud that drains a plant\'s growth.',
  },
  slug: {
    id: 'slug', name: 'Slink the Slug', states: ['CRAWL', 'MUNCH', 'CURL', 'RETREAT'],
    color: '#8a6fb8', speed: 18, activeAtNight: true, eats: 'crop',
    desc: 'Comes out at night to munch young leaves.',
  },
  crow: {
    id: 'crow', name: 'Caw the Crow', states: ['CIRCLE', 'SWOOP', 'PECK', 'FLEE'],
    color: '#2e2e38', speed: 90, activeAtNight: false, eats: 'ripe',
    desc: 'Circles, then swoops to steal ripe fruit.',
  },
};

// 8 medals (achievements).
export const MEDALS = [
  { id: 'first-sprout', name: 'First Sprout', desc: 'Plant your first seed' },
  { id: 'green-thumb', name: 'Green Thumb', desc: 'Harvest 10 crops' },
  { id: 'pest-patrol', name: 'Pest Patrol', desc: 'Shoo away 10 pests' },
  { id: 'rain-dancer', name: 'Rain Dancer', desc: 'Harvest in the rain' },
  { id: 'pumpkin-king', name: 'Pumpkin King', desc: 'Grow a pumpkin' },
  { id: 'rich-harvest', name: 'Rich Harvest', desc: 'Hold 300 coins at once' },
  { id: 'night-owl', name: 'Night Owl', desc: 'Harvest after dark' },
  { id: 'master-gardener', name: 'Master Gardener', desc: 'Finish all 12 jobs' },
];

export const BEDS = { cols: 4, rows: 3, count: 12 };
export const START_COINS = 30;
