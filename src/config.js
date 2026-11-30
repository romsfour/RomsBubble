// Board geometry (logical units; the canvas scales them to the screen).
export const COLS = 8;
export const BUBBLE_RADIUS = 20;
export const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2;
export const ROW_HEIGHT = BUBBLE_RADIUS * Math.sqrt(3);
export const BOARD_WIDTH = (COLS * 2 + 1) * BUBBLE_RADIUS;
export const BOARD_HEIGHT = 600;

// Rules.
export const INITIAL_ROWS = 5;
export const MAX_ROWS = 13; // a bubble at row index >= MAX_ROWS ends the game
export const MIN_CLUSTER = 3;
export const MISSES_BEFORE_NEW_ROW = 5;
export const POINTS_PER_POP = 10;
export const POINTS_PER_DROP = 20;
export const CLEAR_BONUS = 1000;
export const COLORS = Object.freeze(['red', 'yellow', 'green', 'blue', 'purple']);

// Shooter.
export const SHOOTER = Object.freeze({ x: BOARD_WIDTH / 2, y: BOARD_HEIGHT - 50 });
export const NEXT_BUBBLE = Object.freeze({ x: BOARD_WIDTH / 2 - 85, y: BOARD_HEIGHT - 32 });
export const NEXT_BUBBLE_SCALE = 0.75;
export const SHOOTER_TOUCH_RADIUS = BUBBLE_RADIUS * 1.4;
export const NEXT_TOUCH_RADIUS = BUBBLE_RADIUS * 1.6;
export const DEADLINE_Y = BUBBLE_RADIUS + (MAX_ROWS - 1) * ROW_HEIGHT + BUBBLE_RADIUS + 4;

// Shot physics.
export const SHOT_SPEED = 1100; // units per second
export const MIN_AIM_ANGLE = (10 * Math.PI) / 180; // forbids near-horizontal shots
export const COLLISION_DISTANCE = BUBBLE_DIAMETER * 0.85; // < diameter lets shots slip through tight gaps
export const TRACE_STEP = BUBBLE_RADIUS / 4;
export const MAX_TRACE_STEPS = 3000;

// Effects.
export const POP_DURATION = 0.3; // seconds
export const POP_STAGGER = 0.03; // delay between bubbles of the same cluster
export const GRAVITY = 1800; // units per second squared
export const DROP_SPREAD = 25; // horizontal speed per column away from the centre
export const DROP_LIFT = -180; // initial upward kick of falling bubbles
export const MAX_FRAME_TIME = 0.05; // clamps long frames (tab switch, slow device)
