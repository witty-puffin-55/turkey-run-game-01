// Turkey Run — configuration: stages, palette, tuning.
// One job: every number the game tunes lives here, so balancing never
// touches the logic files.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;

// The run is 1800 m long, split into three stages. Each stage changes the
// palette, the scenery and the hazard mix; speed and spawn pressure rise.
export const STAGES = [
  {
    name: 'THE FARMYARD',
    from: 0,
    to: 600,
    skyTop: '#f7b733',
    skyBottom: '#fde8c4',
    sun: '#fff3b0',
    hillFar: '#c98a4b',
    hillNear: '#a86f35',
    ground: '#8a5a2b',
    grass: '#7fae4c',
    accent: '#e2703a',
    hazards: ['fence', 'haybale', 'branch', 'puddle'],
    banner: 'THE FARMYARD — run, turkey, run!',
  },
  {
    name: 'THE BARN',
    from: 600,
    to: 1200,
    skyTop: '#d97b4f',
    skyBottom: '#f6d9a8',
    sun: '#ffe9a8',
    hillFar: '#8f5a3c',
    hillNear: '#6e452c',
    ground: '#6b4423',
    grass: '#94a04a',
    accent: '#c94f2e',
    hazards: ['fence', 'haybale', 'branch', 'knife', 'puddle'],
    banner: 'THE BARN — watch for the carving knife!',
  },
  {
    name: 'THE KITCHEN',
    from: 1200,
    to: 1800,
    skyTop: '#8e3b2f',
    skyBottom: '#e8a06a',
    sun: '#ffd166',
    hillFar: '#5e2f26',
    hillNear: '#47231d',
    ground: '#4a2c20',
    grass: '#b07a3e',
    accent: '#ff5d3a',
    hazards: ['oven', 'knife', 'fence', 'branch', 'puddle'],
    banner: 'THE KITCHEN — dodge the oven, escape the knife!',
  },
];

export const RUN_LENGTH_M = 1800;
export const PX_PER_M = 50;

// Player tuning.
export const PLAYER = {
  x: 300, // fixed screen position; the world scrolls past
  width: 64,
  height: 78,
  duckHeight: 40,
  jumpVelocity: -980,
  gravity: 2700,
  maxFall: 1200,
};

// Farmer chase tuning: gap in metres. A hit costs 6 m; clean running
// recovers 0.35 m/s up to the start gap. Gap 0 means caught.
export const FARMER = {
  startGapM: 18,
  hitCostM: 6,
  recoverMps: 0.35,
  warnGapM: 5,
  visibleGapM: 9,
};

// Speed tuning: px/s of world scroll.
export const SPEED = {
  start: 380,
  rampPerSecond: 3.2,
  max: 640,
};

// Scoring.
export const SCORE = {
  perMetre: 1,
  corn: 10,
  goldenCorn: 50,
  pumpkinFeather: 0, // pumpkin restores a feather, no points
  maxFeathers: 3,
};

// Spawn tuning: gap between hazard groups in px, shrinking with speed.
export const SPAWN = {
  minGapPx: 420,
  maxGapPx: 760,
  cornArcChance: 0.55,
  goldenChance: 0.12,
  pumpkinChance: 0.1,
};
