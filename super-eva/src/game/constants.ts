export const GAME_WIDTH = 360;
export const GAME_HEIGHT = 640;

export const WORLD_WIDTH = 720;
export const WORLD_HEIGHT = 1040;

export const GIFT_TOTAL = 6;
export const TIME_LIMIT_SECONDS = 90;

export const FONT_STACK = '"Press Start 2P", monospace';

export const PLAYER_MIN_X = 30;
export const PLAYER_MAX_X = 690;
export const PLAYER_MIN_Y = 322;
export const PLAYER_MAX_Y = 1002;
export const PLAYER_SPEED = 160;

export const HUD_HEIGHT = 44;

export const DIRECTIONS = ['down', 'left', 'right', 'up'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export const DIRECTION_ROW: Record<Direction, number> = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
};

export type SpotKind = 'pine' | 'snowman' | 'bush' | 'snowpile' | 'sled';
export type SpotContent = 'gift' | 'empty' | 'grinch';

export interface SpotDef {
  kind: SpotKind;
  x: number;
  y: number;
}

/** Searchable spots around the village (bottom-center coordinates in world space). */
export const SPOT_DEFS: SpotDef[] = [
  { kind: 'pine', x: 94, y: 340 },
  { kind: 'snowman', x: 246, y: 384 },
  { kind: 'bush', x: 620, y: 350 },
  { kind: 'snowpile', x: 520, y: 420 },
  { kind: 'sled', x: 150, y: 610 },
  { kind: 'pine', x: 500, y: 700 },
  { kind: 'snowman', x: 236, y: 736 },
  { kind: 'bush', x: 656, y: 830 },
  { kind: 'snowpile', x: 492, y: 950 },
  { kind: 'pine', x: 96, y: 935 },
];
