// Northlight Courier — shared constants for the aurora-fjord mail run.
export const WORLD = {
  runway: { x: 0, y: -2600, heading: 0, length: 900, width: 46, elevation: 24 },
  seaLevel: 0,
  ceilingFt: 9500,
};

export const PLANE = {
  stallKt: 52,
  cruiseKt: 118,
  maxKt: 168,
  minKt: 34,
  turnRateDeg: 34,
  climbFpmAtCruise: 1450,
};

export const MISSIONS = [
  {
    id: 'fjord-post',
    name: '1 · Fjord Post',
    brief: 'Thread 6 aurora rings up the fjord, then land on the ice strip.',
    rings: 6, fuel: 100, windKt: 4, gust: 0.25, parSec: 210, sky: 0,
  },
  {
    id: 'aurora-sprint',
    name: '2 · Aurora Sprint',
    brief: '8 rings, a crosswind off the peaks, and the clock is unkind.',
    rings: 8, fuel: 82, windKt: 13, gust: 0.7, parSec: 230, sky: 1,
  },
  {
    id: 'whiteout-rescue',
    name: '3 · Whiteout Rescue',
    brief: 'Low fuel, hard gusts, 7 rings — bring the medicine home.',
    rings: 7, fuel: 58, windKt: 19, gust: 1.25, parSec: 250, sky: 2,
  },
];

export const PALETTE = {
  ink: '#0b1c2c', panel: 'rgba(8,24,38,0.82)', line: 'rgba(150,220,255,0.55)',
  glow: '#7ef0c9', amber: '#ffc46b', red: '#ff6b5e', cream: '#fff3d6',
};
