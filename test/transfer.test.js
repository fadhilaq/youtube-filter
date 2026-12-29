import test from 'node:test';
import assert from 'node:assert/strict';
import { packSettings, unpackSettings } from '../js/transfer.js';

const settings = {
  apiKey: 'key', hideShorts: false, hideLive: true,
  sources: [{ id: 'UC1', type: 'channel', title: 'Lagu Anak 🎵 日本', playlistId: 'UU1' }],
  categories: [{ name: 'LEGO', keywords: ['duplo'] }],
  pin: { salt: 'aa', hash: 'bb', fails: 3, lockedUntil: 9 },
};

test('settings survive a setup link, without PIN lockout state', () => {
  const text = packSettings(settings);
  assert.match(text, /^[\w-]+$/);
  assert.deepEqual(unpackSettings(text), { ...settings, pin: { salt: 'aa', hash: 'bb', fails: 0, lockedUntil: 0 } });
  assert.equal(unpackSettings(packSettings({ ...settings, pin: null })).pin, null);
});

test('damaged setup links are rejected', () => {
  const good = packSettings(settings);
  for (const bad of ['', '%%%', good.slice(0, -20), btoa('null'), btoa('{"apiKey":"k","sources":[{}]}')]) {
    assert.equal(unpackSettings(bad), null);
  }
});

test('links made before categories existed still work', () => {
  const { categories, ...old } = settings;
  assert.equal('categories' in unpackSettings(packSettings(old)), false);
});
