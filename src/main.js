// Entry point: wires the pure game state to the screen, the finger and the speakers.
import { MAX_FRAME_TIME } from './config.js';
import { aimAt, cancelAim, createGame, isSwapPoint, pause, release, resume, swap, tick } from './game.js';
import { createAudio } from './audio.js';
import { bindPointer } from './input.js';
import { createRenderer } from './render.js';
import { createStorage } from './storage.js';
import { createUi } from './ui.js';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

const storage = createStorage();
const audio = createAudio(storage);
const canvas = document.getElementById('board');
const stage = document.getElementById('stage');
const renderer = createRenderer(canvas, stage);

let state = pause(createGame({ rng: Math.random, best: storage.loadBest() }));
let gesture = null; // 'aim' | 'swap' | null
let lastTime = performance.now();

function saveBest() {
  if (state.best > storage.loadBest()) {
    storage.saveBest(state.best);
  }
}

function startGame() {
  audio.unlock();
  state = createGame({ rng: Math.random, best: Math.max(state.best, storage.loadBest()) });
  gesture = null;
  ui.showScreen(null);
}

function pauseGame() {
  if (state.status !== 'playing') {
    return;
  }
  state = pause(state);
  gesture = null;
  saveBest();
  ui.showScreen('pause');
}

function resumeGame() {
  audio.unlock();
  state = resume(state);
  ui.showScreen(null);
}

function showMenu() {
  state = pause(state);
  saveBest();
  ui.showMenu(state.best);
}

function toggleSound() {
  audio.unlock();
  ui.setMuted(audio.toggleMuted());
}

const ui = createUi(document, {
  onPlay: startGame,
  onPause: pauseGame,
  onResume: resumeGame,
  onMenu: showMenu,
  onToggleSound: toggleSound,
});

bindPointer(canvas, {
  onStart(point) {
    audio.unlock();
    gesture = isSwapPoint(point) ? 'swap' : 'aim';
    if (gesture === 'aim') {
      state = aimAt(state, point);
    }
  },
  onMove(point) {
    if (gesture === 'aim') {
      state = aimAt(state, point);
    }
  },
  onEnd(point) {
    audio.unlock(); // iOS only starts or resumes audio on touch end, not touch start
    const before = state;
    if (gesture === 'swap' && isSwapPoint(point)) {
      state = swap(state);
      if (state !== before) {
        audio.play('swap');
      }
    } else if (gesture === 'aim') {
      state = release(state, point);
      if (state.shot !== null && before.shot === null) {
        audio.play('shoot');
      }
    }
    gesture = null;
  },
  onCancel() {
    gesture = null;
    state = cancelAim(state);
  },
});

function handleEvents(events) {
  events.forEach((name) => audio.play(name));
  if (events.includes('over')) {
    saveBest();
    ui.showGameOver(state);
  }
}

function frame(now) {
  // Scheduled first, so one failing frame cannot freeze the game for good.
  requestAnimationFrame(frame);
  const dt = Math.min(Math.max(0, (now - lastTime) / 1000), MAX_FRAME_TIME);
  lastTime = now;
  const result = tick(state, dt, Math.random);
  state = result.state;
  handleEvents(result.events);
  ui.updateHud(state);
  renderer.draw(state, now / 1000);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pauseGame();
  }
});
document.addEventListener('gesturestart', (event) => event.preventDefault());
new ResizeObserver(() => renderer.resize()).observe(stage);

ui.setMuted(audio.isMuted());
ui.showMenu(state.best);
requestAnimationFrame(frame);

// Offline support. Skipped on this computer so code changes show up right away.
if ('serviceWorker' in navigator && !LOCAL_HOSTS.has(location.hostname)) {
  navigator.serviceWorker
    .register('./sw.js')
    .catch((error) => console.warn('RomsBubble: offline mode unavailable', error));
}
