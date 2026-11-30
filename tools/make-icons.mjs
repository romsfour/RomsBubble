// Generates the app icons (PNG) without any dependency: three glossy bubbles
// on the game's background gradient. Run with `npm run icons`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const OUTPUT_DIR = new URL('../icons/', import.meta.url);
const SIZES = { 'icon-512.png': 512, 'icon-192.png': 192, 'apple-touch-icon.png': 180 };
const SUPERSAMPLING = 4;

const hex = (value) => [1, 3, 5].map((i) => Number.parseInt(value.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((channel, i) => channel + (b[i] - channel) * t);
const clamp01 = (value) => Math.min(1, Math.max(0, value));
const smoothstep = (edge0, edge1, value) => {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

const BACKGROUND_TOP = hex('#3a2390');
const BACKGROUND_BOTTOM = hex('#120c35');
const GLOW = hex('#ff4d8d');
const RADIUS = 0.18;
const HEIGHT_OFFSET = (RADIUS * Math.sqrt(3)) / 3;
const BUBBLES = [
  { x: 0.5 - RADIUS, y: 0.5 - HEIGHT_OFFSET, light: '#ffb3c0', base: '#ff3b5c', dark: '#a50e2c' },
  { x: 0.5 + RADIUS, y: 0.5 - HEIGHT_OFFSET, light: '#b5d3ff', base: '#2f80ff', dark: '#123b9e' },
  { x: 0.5, y: 0.5 + 2 * HEIGHT_OFFSET, light: '#fff3b0', base: '#ffc21a', dark: '#b86f00' },
].map((bubble) => ({ ...bubble, light: hex(bubble.light), base: hex(bubble.base), dark: hex(bubble.dark) }));

function background(u, v) {
  const gradient = mix(BACKGROUND_TOP, BACKGROUND_BOTTOM, v);
  const glow = 0.35 * (1 - smoothstep(0, 0.55, Math.hypot(u - 0.25, v - 0.15)));
  const shadow = BUBBLES.reduce((total, bubble) => {
    const distance = Math.hypot(u - bubble.x, v - bubble.y - 0.025) - RADIUS;
    return Math.max(total, 0.45 * (1 - smoothstep(0, 0.05, distance)));
  }, 0);
  return mix(mix(gradient, GLOW, glow), [0, 0, 0], shadow);
}

function bubbleColor(bubble, dx, dy) {
  const fromLight = Math.hypot(dx + 0.35, dy + 0.4);
  const body = mix(mix(bubble.light, bubble.base, smoothstep(0, 0.6, fromLight)), bubble.dark, smoothstep(0.6, 1.4, fromLight));
  const shine = (1 - smoothstep(0, 0.32, Math.hypot((dx + 0.36) / 1.3, dy + 0.44))) * 0.95;
  return mix(body, [255, 255, 255], shine);
}

function sample(u, v) {
  const hit = BUBBLES.find((bubble) => Math.hypot(u - bubble.x, v - bubble.y) <= RADIUS * 0.97);
  if (!hit) {
    return background(u, v);
  }
  return bubbleColor(hit, (u - hit.x) / RADIUS, (v - hit.y) / RADIUS);
}

function render(size) {
  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const total = [0, 0, 0];
      for (let sy = 0; sy < SUPERSAMPLING; sy += 1) {
        for (let sx = 0; sx < SUPERSAMPLING; sx += 1) {
          const color = sample((x + (sx + 0.5) / SUPERSAMPLING) / size, (y + (sy + 0.5) / SUPERSAMPLING) / size);
          color.forEach((channel, i) => {
            total[i] += channel;
          });
        }
      }
      const offset = (y * size + x) * 4;
      total.forEach((channel, i) => {
        pixels[offset + i] = Math.round(channel / SUPERSAMPLING ** 2);
      });
      pixels[offset + 3] = 255;
    }
  }
  return pixels;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return c >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(size, rgba) {
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA, no interlace
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    signature,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
Object.entries(SIZES).forEach(([name, size]) => {
  writeFileSync(new URL(name, OUTPUT_DIR), encodePng(size, render(size)));
  process.stdout.write(`icons/${name} (${size}x${size})\n`);
});
