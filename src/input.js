// Turns pointer events (finger or mouse) into board coordinates.
// One finger is followed at a time; a new touch takes over, so a touch that
// iOS never finished (app switch, system gesture) cannot lock the board.
import { BOARD_HEIGHT, BOARD_WIDTH } from './config.js';

export function bindPointer(canvas, { onStart, onMove, onEnd, onCancel }) {
  let activePointer = null;

  const toBoard = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * BOARD_WIDTH) / rect.width,
      y: ((event.clientY - rect.top) * BOARD_HEIGHT) / rect.height,
    };
  };

  const isActive = (event) => event.pointerId === activePointer;

  const cancel = (event) => {
    if (isActive(event)) {
      activePointer = null;
      onCancel();
    }
  };

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    activePointer = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    onStart(toBoard(event));
  });

  canvas.addEventListener('pointermove', (event) => {
    if (isActive(event)) {
      event.preventDefault();
      onMove(toBoard(event));
    }
  });

  canvas.addEventListener('pointerup', (event) => {
    if (isActive(event)) {
      event.preventDefault();
      activePointer = null;
      onEnd(toBoard(event));
    }
  });

  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('lostpointercapture', cancel);
}
