// Best score and sound setting, kept on the device.
// Private browsing or a full disk can make localStorage throw: the game keeps working.
const BEST_KEY = 'romsbubble.best';
const MUTED_KEY = 'romsbubble.muted';

export function createStorage(store = globalThis.localStorage) {
  function read(key) {
    try {
      return store?.getItem(key) ?? null;
    } catch (error) {
      console.warn(`RomsBubble: cannot read "${key}"`, error);
      return null;
    }
  }

  function write(key, value) {
    try {
      store?.setItem(key, value);
    } catch (error) {
      console.warn(`RomsBubble: cannot save "${key}"`, error);
    }
  }

  return {
    loadBest() {
      const raw = read(BEST_KEY);
      const value = raw === null || raw === '' ? 0 : Number(raw);
      return Number.isSafeInteger(value) && value > 0 ? value : 0;
    },
    saveBest(best) {
      write(BEST_KEY, String(best));
    },
    loadMuted() {
      return read(MUTED_KEY) === '1';
    },
    saveMuted(isMuted) {
      write(MUTED_KEY, isMuted ? '1' : '0');
    },
  };
}
