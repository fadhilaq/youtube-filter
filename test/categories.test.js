import test from 'node:test';
import assert from 'node:assert/strict';
import { categoryMatcher, parseKeywords } from '../js/categories.js';

const v = (title, over) => ({ title, channelTitle: 'Chan', sources: ['s1'], ...over });

test('categories match titles, channels and playlists', () => {
  const m = (name, keywords = [], sources = []) => categoryMatcher({ name, keywords }, sources);
  assert.equal(m('BabyBus')(v('Baby Bus songs')), true);
  assert.equal(m('Baby Bus')(v('x', { channelTitle: 'BabyBus - Kids TV' })), true);
  assert.equal(m('lego')(v('LEGO® City')), true);
  assert.equal(m('lego')(v('An allegory')), false);
  assert.equal(m('Doraemon', ['ドラえもん'])(v('映画ドラえもん')), true);
  assert.equal(m('Minecraft', [], [{ id: 's1', title: 'Best Minecraft' }])(v('Episode 1')), true);
  assert.equal(m('!!', ['(.*'])(v('anything')), false);
});

test('parseKeywords trims and removes repeats', () => {
  assert.deepEqual(parseKeywords(' a, b ,,a'), ['a', 'b']);
});
