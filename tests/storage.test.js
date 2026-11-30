import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStorage } from '../src/storage.js';

function fakeStore(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    data,
  };
}

test('the best score round-trips and starts at zero', () => {
  const store = fakeStore();
  const storage = createStorage(store);
  assert.equal(storage.loadBest(), 0);
  storage.saveBest(1250);
  assert.equal(storage.loadBest(), 1250);
});

test('a corrupted best score is ignored', () => {
  ['abc', '-40', '12.5', ''].forEach((value) => {
    assert.equal(createStorage(fakeStore({ 'romsbubble.best': value })).loadBest(), 0);
  });
});

test('the sound setting round-trips', () => {
  const storage = createStorage(fakeStore());
  assert.equal(storage.loadMuted(), false);
  storage.saveMuted(true);
  assert.equal(storage.loadMuted(), true);
  storage.saveMuted(false);
  assert.equal(storage.loadMuted(), false);
});

test('a broken or missing store does not crash the game', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const broken = {
    getItem: () => {
      throw new Error('denied');
    },
    setItem: () => {
      throw new Error('full');
    },
  };
  const storage = createStorage(broken);
  assert.equal(storage.loadBest(), 0);
  storage.saveBest(10);
  assert.equal(warn.mock.callCount(), 2);
  assert.equal(createStorage(null).loadMuted(), false);
});
