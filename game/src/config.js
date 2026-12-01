// SUNNYPATCH — config.js
// One job: every tunable number of the game, in one place.
// Crops, seasons, prices, the calendar and the win goal live here so a
// balance change never touches game logic.

export const VIEW = { width: 1280, height: 720 };

// The season: 4 seasons, 10 days each, 40 days a year. Reach the coin
// goal before the last day of Winter ends or the season beats you.
export const DAYS_PER_SEASON = 10;
export const SEASONS = [
  { name: 'Spring', color: '#7ec850', light: '#bfe89a', icon: '🌱', sky: '#a8dcf0' },
  { name: 'Summer', color: '#f2b705', light: '#ffe08a', icon: '☀️', sky: '#8fd0f5' },
  { name: 'Autumn', color: '#e07b39', light: '#f7b98a', icon: '🍂', sky: '#e8c49a' },
  { name: 'Winter', color: '#7fa8d9', light: '#c3d9f2', icon: '❄️', sky: '#c9d6e8' },
];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length; // 40
export const GOAL_COINS = 500;

// Garden layout: 4 columns x 3 rows of beds.
export const PLOT_COLS = 4;
export const PLOT_ROWS = 3;
export const PLOT_W = 168;
export const PLOT_H = 108;
export const PLOT_GAP_X = 26;
export const PLOT_GAP_Y = 22;
export const GARDEN_X = 56;
export const GARDEN_Y = 118;

// Right-hand panel (seed shop, harvest crate, watering can).
export const PANEL_X = 880;
export const PANEL_W = 344;

// Five original crops. growDays is days to maturity at rate 1 (watered,
// in a neutral season). favourite doubles growth and pays +50% at the
// crate; hated will not grow at all in that season.
export const CROPS = {
  bean: {
    id: 'bean', name: 'Sproutbean', key: '1',
    seedPrice: 3, sellPrice: 6, growDays: 3,
    favourite: 0, hated: -1, // Spring favourite
    sprout: '#5da83c', leaf: '#3f8f2a', fruit: '#8fce5a',
    blurb: 'Fast and forgiving. Loves Spring.',
  },
  petal: {
    id: 'petal', name: 'Sunpetal', key: '2',
    seedPrice: 6, sellPrice: 12, growDays: 4,
    favourite: 1, hated: 3, // Summer favourite, hates Winter
    sprout: '#7fb84a', leaf: '#4d9c33', fruit: '#ffb400',
    blurb: 'A bright flower. Loves Summer.',
  },
  melon: {
    id: 'melon', name: 'Moonmelon', key: '3',
    seedPrice: 12, sellPrice: 30, growDays: 6,
    favourite: 1, hated: 3, // Summer favourite, hates Winter
    sprout: '#6fae4e', leaf: '#2f7d32', fruit: '#b8e986',
    blurb: 'Slow, heavy, worth it. Loves Summer.',
  },
  pepper: {
    id: 'pepper', name: 'Emberpepper', key: '4',
    seedPrice: 9, sellPrice: 20, growDays: 5,
    favourite: 2, hated: 0, // Autumn favourite, hates Spring
    sprout: '#5da83c', leaf: '#357a2e', fruit: '#e2452c',
    blurb: 'Hot and proud. Loves Autumn.',
  },
  berry: {
    id: 'berry', name: 'Frostberry', key: '5',
    seedPrice: 10, sellPrice: 24, growDays: 5,
    favourite: 3, hated: 1, // Winter favourite, hates Summer
    sprout: '#6d8fbf', leaf: '#3a5f8a', fruit: '#7b5fc7',
    blurb: 'Sweetens in the cold. Loves Winter.',
  },
};
export const CROP_ORDER = ['bean', 'petal', 'melon', 'pepper', 'berry'];

// Growth stages shown on the bed: 0 seed, 1 sprout, 2 leafy, 3 budding,
// 4 mature (ready to harvest).
export const STAGE_NAMES = ['Seed', 'Sprout', 'Leafy', 'Budding', 'Ready!'];

// Starting purse and seed pouch.
export const START_COINS = 30;
export const START_SEEDS = { bean: 4, petal: 2, melon: 0, pepper: 0, berry: 0 };

// Daily chances, rolled with the seeded RNG at the end of each day.
export const RAIN_CHANCE = 0.2; // rain waters every bed for free
export const PEST_CHANCE = 0.25; // aphids hit one planted bed

// Water: watering a bed fills it to 2; each dawn it drops by 1.
// A bed only grows while it holds water.
export const WATER_MAX = 2;

// How long a toast message stays on screen (seconds).
export const TOAST_SECONDS = 3.2;
