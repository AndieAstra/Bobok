/** Classic Frogger grid: discrete hop cells */

export const CELL = 1.15;
export const COLS = 13;
export const PLAY_WIDTH = COLS * CELL;

/** Rows from south (start) to north (homes) */
export const ROW = {
  START: 0,
  ROAD_1: 1,
  ROAD_2: 2,
  ROAD_3: 3,
  ROAD_4: 4,
  ROAD_5: 5,
  MEDIAN: 6,
  RIVER_1: 7, // diving turtles
  RIVER_2: 8, // logs + lady frog
  RIVER_3: 9, // diving turtles
  RIVER_4: 10, // logs
  RIVER_5: 11, // logs / alligators
  HOME: 12,
} as const;

export const ROW_COUNT = 13;
export const WORLD_DEPTH = ROW_COUNT * CELL;

export const FROG_START_COL = 6;
export const HOME_COUNT = 5;
export const HOME_COLS = [1, 4, 6, 9, 11] as const;

export const TIME_LIMIT = 45; // seconds — more time to wait for openings
export const START_LIVES = 5;
export const EXTRA_LIFE_SCORE = 20_000;

export const SCORE = {
  FORWARD: 10,
  HOME: 50,
  TIME_HALF_SEC: 10,
  LADY: 200,
  FLY: 200,
  LEVEL: 1000,
} as const;

export const HOME_ACCEPT_RADIUS = 1.15;

export function rowZ(row: number): number {
  return row * CELL;
}

export function colX(col: number): number {
  return (col - (COLS - 1) / 2) * CELL;
}

export function worldToCol(x: number): number {
  return x / CELL + (COLS - 1) / 2;
}

export function clampCol(col: number): number {
  return Math.max(0, Math.min(COLS - 1, col));
}
