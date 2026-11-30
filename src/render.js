// Draws the game state on the canvas. Bubbles are pre-rendered once per size
// into small sprites, so each frame is only a handful of drawImage calls.
// Drawing functions receive a `view`: { ctx, pixelRatio, sprites }.
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  BUBBLE_RADIUS,
  DEADLINE_Y,
  MAX_ROWS,
  NEXT_BUBBLE,
  NEXT_BUBBLE_SCALE,
  POP_DURATION,
  SHOOTER,
} from './config.js';
import { isPending } from './effects.js';
import { shotPosition } from './game.js';
import { cellCenter, occupiedCells } from './grid.js';
import { pathLength, pointAlongPath } from './physics.js';

export const PALETTE = Object.freeze({
  red: { light: '#ffb3c0', base: '#ff3b5c', dark: '#a50e2c' },
  yellow: { light: '#fff3b0', base: '#ffc21a', dark: '#b86f00' },
  green: { light: '#b4f7d0', base: '#22c96b', dark: '#0a6e35' },
  blue: { light: '#b5d3ff', base: '#2f80ff', dark: '#123b9e' },
  purple: { light: '#e2c4ff', base: '#9b4dff', dark: '#4f1a9e' },
});

const TAU = Math.PI * 2;
const MAX_PIXEL_RATIO = 3;
const GUIDE_START = 30;
const GUIDE_SPACING = 15;
const GUIDE_DOT_RADIUS = 2.8;
const POP_GROWTH = 0.5;
const POP_PARTICLES = 7;
const POP_SPREAD = 30;
const DANGER_ROWS = 3;
const PANEL_RADIUS = 18;
const SHOOTER_RING = BUBBLE_RADIUS * 1.45;

function createSprite(colors, radiusPx) {
  const size = Math.ceil(radiusPx * 2 + 2);
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext('2d');
  const c = size / 2;
  const r = radiusPx;

  const body = ctx.createRadialGradient(c - r * 0.35, c - r * 0.4, r * 0.05, c, c, r);
  body.addColorStop(0, colors.light);
  body.addColorStop(0.45, colors.base);
  body.addColorStop(1, colors.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(c, c, r * 0.98, 0, TAU);
  ctx.fill();

  const shine = ctx.createRadialGradient(c - r * 0.38, c - r * 0.45, 0, c - r * 0.38, c - r * 0.45, r * 0.42);
  shine.addColorStop(0, 'rgba(255,255,255,0.95)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  ctx.beginPath();
  ctx.ellipse(c - r * 0.36, c - r * 0.44, r * 0.42, r * 0.3, -0.6, 0, TAU);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(c + r * 0.3, c + r * 0.55, r * 0.22, r * 0.09, -0.5, 0, TAU);
  ctx.fill();
  return sprite;
}

function createSprites(pixelRatio) {
  return Object.fromEntries(
    Object.entries(PALETTE).map(([name, colors]) => [name, createSprite(colors, BUBBLE_RADIUS * pixelRatio)]),
  );
}

function circlePath(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
}

function drawBubble(view, color, x, y, scale = 1, alpha = 1) {
  const sprite = view.sprites[color];
  if (!sprite || alpha <= 0) {
    return;
  }
  const size = (sprite.width / view.pixelRatio) * scale;
  view.ctx.globalAlpha = alpha;
  view.ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
  view.ctx.globalAlpha = 1;
}

function drawPanel(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(0.5, 0.5, BOARD_WIDTH - 1, BOARD_HEIGHT - 1, PANEL_RADIUS);
  } else {
    ctx.rect(0.5, 0.5, BOARD_WIDTH - 1, BOARD_HEIGHT - 1);
  }
  ctx.fill();
  ctx.stroke();
}

function drawDeadline(ctx, grid, time) {
  const isDanger = grid.rows.length >= MAX_ROWS - DANGER_ROWS;
  const alpha = isDanger ? 0.55 + 0.45 * Math.sin(time * 8) : 0.3;
  ctx.save();
  ctx.strokeStyle = `rgba(255, 77, 109, ${alpha})`;
  ctx.lineWidth = isDanger ? 3 : 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(10, DEADLINE_Y);
  ctx.lineTo(BOARD_WIDTH - 10, DEADLINE_Y);
  ctx.stroke();
  ctx.restore();
}

function drawGrid(view, grid) {
  occupiedCells(grid).forEach(({ row, col, color }) => {
    const { x, y } = cellCenter(grid, row, col);
    drawBubble(view, color, x, y);
  });
}

function drawPop(view, effect) {
  const { ctx } = view;
  const progress = effect.age / POP_DURATION;
  const fade = 1 - progress;
  const distance = BUBBLE_RADIUS * 0.6 + progress * POP_SPREAD;
  drawBubble(view, effect.color, effect.x, effect.y, 1 + progress * POP_GROWTH, fade * 0.8);
  ctx.fillStyle = PALETTE[effect.color].light;
  ctx.globalAlpha = fade;
  Array.from({ length: POP_PARTICLES }, (_, index) => (index / POP_PARTICLES) * TAU).forEach((angle) => {
    circlePath(ctx, effect.x + Math.cos(angle) * distance, effect.y + Math.sin(angle) * distance, 3.5 * fade + 0.5);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawEffects(view, effects) {
  effects.forEach((effect) => {
    if (effect.kind === 'drop' || isPending(effect)) {
      drawBubble(view, effect.color, effect.x, effect.y);
    } else {
      drawPop(view, effect);
    }
  });
}

function drawGuide(ctx, state) {
  const trace = state.aim?.trace;
  if (!trace || state.current === null) {
    return;
  }
  const total = pathLength(trace.path);
  ctx.fillStyle = PALETTE[state.current].light;
  for (let travelled = GUIDE_START; travelled < total - BUBBLE_RADIUS; travelled += GUIDE_SPACING) {
    const point = pointAlongPath(trace.path, travelled);
    ctx.globalAlpha = 0.95 - 0.55 * (travelled / total);
    circlePath(ctx, point.x, point.y, GUIDE_DOT_RADIUS);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const end = trace.path.at(-1);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  circlePath(ctx, end.x, end.y, BUBBLE_RADIUS - 2);
  ctx.stroke();
  ctx.restore();
}

function drawAimPointer(ctx, angle) {
  const dx = Math.cos(angle);
  const dy = -Math.sin(angle);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(SHOOTER.x + dx * BUBBLE_RADIUS * 1.55, SHOOTER.y + dy * BUBBLE_RADIUS * 1.55);
  ctx.lineTo(SHOOTER.x + dx * BUBBLE_RADIUS * 2.1, SHOOTER.y + dy * BUBBLE_RADIUS * 2.1);
  ctx.stroke();
}

function drawShooter(view, state) {
  const { ctx } = view;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  circlePath(ctx, SHOOTER.x, SHOOTER.y, SHOOTER_RING);
  ctx.fill();
  ctx.stroke();
  if (state.aim) {
    drawAimPointer(ctx, state.aim.angle);
  }
  if (state.current !== null) {
    drawBubble(view, state.current, SHOOTER.x, SHOOTER.y);
  }
}

function drawNext(view, state) {
  const { ctx } = view;
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  circlePath(ctx, NEXT_BUBBLE.x, NEXT_BUBBLE.y, BUBBLE_RADIUS * NEXT_BUBBLE_SCALE * 1.3);
  ctx.fill();
  drawBubble(view, state.next, NEXT_BUBBLE.x, NEXT_BUBBLE.y, NEXT_BUBBLE_SCALE);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '700 15px -apple-system, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⇄', (NEXT_BUBBLE.x + SHOOTER.x) / 2 - 4, NEXT_BUBBLE.y - 6);
}

function drawShot(view, state) {
  const position = shotPosition(state);
  if (position) {
    drawBubble(view, state.shot.color, position.x, position.y);
  }
}

function contentSize(container) {
  const style = getComputedStyle(container);
  const px = (value) => Number.parseFloat(value) || 0;
  return {
    width: container.clientWidth - px(style.paddingLeft) - px(style.paddingRight),
    height: container.clientHeight - px(style.paddingTop) - px(style.paddingBottom),
  };
}

export function createRenderer(canvas, container) {
  const ctx = canvas.getContext('2d');
  let view = { ctx, pixelRatio: 1, sprites: {} };

  function resize() {
    const { width, height } = contentSize(container);
    if (width <= 0 || height <= 0) {
      return;
    }
    const scale = Math.min(width / BOARD_WIDTH, height / BOARD_HEIGHT);
    const pixelRatio = scale * Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    canvas.style.width = `${BOARD_WIDTH * scale}px`;
    canvas.style.height = `${BOARD_HEIGHT * scale}px`;
    canvas.width = Math.round(BOARD_WIDTH * pixelRatio);
    canvas.height = Math.round(BOARD_HEIGHT * pixelRatio);
    view = { ctx, pixelRatio, sprites: createSprites(pixelRatio) };
  }

  function draw(state, time) {
    ctx.setTransform(view.pixelRatio, 0, 0, view.pixelRatio, 0, 0);
    ctx.clearRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
    drawPanel(ctx);
    drawDeadline(ctx, state.grid, time);
    drawGrid(view, state.grid);
    drawGuide(ctx, state);
    drawEffects(view, state.effects);
    drawNext(view, state);
    drawShooter(view, state);
    drawShot(view, state);
  }

  resize();
  return { resize, draw };
}
