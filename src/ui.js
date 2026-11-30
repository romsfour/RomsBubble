// HTML part of the game: score bar, buttons and the menu / pause / game over screens.
import { MISSES_BEFORE_NEW_ROW } from './config.js';

const IDS = Object.freeze([
  'score',
  'best',
  'misses',
  'menu',
  'pause',
  'gameover',
  'final-score',
  'final-best',
  'new-record',
  'menu-best',
  'sound-btn',
  'pause-btn',
  'play-btn',
  'resume-btn',
  'restart-btn',
  'pause-menu-btn',
  'replay-btn',
  'over-menu-btn',
]);
const LOW_MISSES = 2;

const formatScore = (value) => value.toLocaleString('fr-FR');

function findElements(doc) {
  const el = Object.fromEntries(IDS.map((id) => [id, doc.getElementById(id)]));
  const missing = IDS.filter((id) => el[id] === null);
  if (missing.length > 0) {
    throw new Error(`RomsBubble: missing page elements: ${missing.join(', ')}`);
  }
  return el;
}

function bindButtons(el, handlers) {
  const bindings = [
    ['play-btn', handlers.onPlay],
    ['replay-btn', handlers.onPlay],
    ['restart-btn', handlers.onPlay],
    ['pause-btn', handlers.onPause],
    ['resume-btn', handlers.onResume],
    ['pause-menu-btn', handlers.onMenu],
    ['over-menu-btn', handlers.onMenu],
    ['sound-btn', handlers.onToggleSound],
  ];
  bindings.forEach(([id, handler]) => el[id].addEventListener('click', handler));
}

export function createUi(doc, handlers) {
  const el = findElements(doc);
  bindButtons(el, handlers);
  const dots = Array.from({ length: MISSES_BEFORE_NEW_ROW }, () => doc.createElement('span'));
  el.misses.append(...dots);
  const screens = { menu: el.menu, pause: el.pause, gameover: el.gameover };
  let shown = { score: null, best: null, missesLeft: null };

  function showScreen(name) {
    Object.entries(screens).forEach(([key, node]) => node.classList.toggle('hidden', key !== name));
  }

  function updateHud(state) {
    if (shown.score !== state.score) {
      el.score.textContent = formatScore(state.score);
    }
    if (shown.best !== state.best) {
      el.best.textContent = formatScore(state.best);
    }
    if (shown.missesLeft !== state.missesLeft) {
      dots.forEach((dot, index) => dot.classList.toggle('on', index < state.missesLeft));
      el.misses.classList.toggle('low', state.missesLeft <= LOW_MISSES);
      el.misses.setAttribute('aria-label', `${state.missesLeft} tirs ratés avant une nouvelle rangée`);
    }
    shown = { score: state.score, best: state.best, missesLeft: state.missesLeft };
  }

  function showMenu(best) {
    el['menu-best'].textContent = formatScore(best);
    showScreen('menu');
  }

  function showGameOver(state) {
    el['final-score'].textContent = formatScore(state.score);
    el['final-best'].textContent = formatScore(state.best);
    el['new-record'].classList.toggle('hidden', state.score <= state.previousBest);
    showScreen('gameover');
  }

  function setMuted(isMuted) {
    el['sound-btn'].classList.toggle('muted', isMuted);
    el['sound-btn'].setAttribute('aria-label', isMuted ? 'Activer le son' : 'Couper le son');
  }

  return { showScreen, showMenu, showGameOver, updateHud, setMuted };
}
