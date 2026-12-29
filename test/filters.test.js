import test from 'node:test';
import assert from 'node:assert/strict';
import { extendOrder, formatDuration, parseDuration, parseSource, pickSuggestions, selectVideos } from '../js/filters.js';

const ID = 'UC' + 'a'.repeat(22);

test('durations', () => {
  assert.equal(parseDuration('PT3M'), 180);
  assert.equal(parseDuration('P1DT2H3M4S'), 93784);
  assert.equal(parseDuration('P0D'), 0);
  assert.equal(parseDuration(undefined), 0);
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(3605), '1:00:05');
});

test('parseSource accepts handles, ids and links', () => {
  const handle = { type: 'channel', by: 'forHandle', value: '@name' };
  assert.deepEqual(parseSource(' @name '), handle);
  assert.deepEqual(parseSource('https://www.youtube.com/@name/videos'), handle);
  assert.deepEqual(parseSource('m.youtube.com/@name?x=1'), handle);
  assert.deepEqual(parseSource(`youtube.com/channel/${ID}`), { type: 'channel', by: 'id', value: ID });
  assert.deepEqual(parseSource('youtube.com/user/old'), { type: 'channel', by: 'forUsername', value: 'old' });
  assert.deepEqual(parseSource('https://youtube.com/playlist?list=PLabcdefghijk'), { type: 'playlist', value: 'PLabcdefghijk' });
});

test('parseSource rejects everything else', () => {
  for (const bad of ['', 'some words', 'https://example.com/@name', 'youtube.com/watch?v=abc', 'youtube.com/%E0%A4%A']) {
    assert.equal(parseSource(bad), null, bad);
  }
});

test('selectVideos filters and sorts newest first', () => {
  const v = (id, over) => ({
    id, title: `Title ${id}`, channelTitle: 'Chan', published: '2026-01-01', seconds: 600,
    live: 'none', embeddable: true, sources: ['s1'], ...over,
  });
  const videos = [
    v('old'), v('new', { published: '2026-02-01', sources: ['s2'] }), v('short', { seconds: 180 }),
    v('live', { live: 'live', seconds: 0, published: '2025-01-01' }), v('soon', { live: 'upcoming' }),
    v('blocked', { embeddable: false }),
  ];
  const ids = (opts) => selectVideos(videos, opts).map((x) => x.id);
  assert.deepEqual(ids({ hideShorts: true, hideLive: false }), ['new', 'old', 'live']);
  assert.deepEqual(ids({ hideShorts: false, hideLive: true }), ['new', 'old', 'short']);
  assert.deepEqual(ids({ hideShorts: true, sourceId: 's2' }), ['new']);
  assert.deepEqual(ids({ hideShorts: true, query: 'chan OLD' }), ['old']);
});

test('pickSuggestions offers only allowed videos, never the current one', () => {
  const videos = Array.from({ length: 8 }, (_, i) => ({
    id: `v${i}`, title: '', channelTitle: '', published: '2026', seconds: i === 0 ? 30 : 600,
    live: 'none', embeddable: true, sources: ['s'],
  }));
  for (const random of [() => 0, () => 0.999, Math.random]) {
    const ids = pickSuggestions(videos, { hideShorts: true }, 'v1', 4, random).map((v) => v.id);
    assert.equal(new Set(ids).size, 4);
    assert.ok(!ids.includes('v0') && !ids.includes('v1'));
  }
  assert.equal(pickSuggestions(videos.slice(0, 3), { hideShorts: true }, 'v1').length, 1);
});

test('videos sort by date, views or a shuffle that stays put', () => {
  const videos = [['a', '2026-01-03', 5], ['b', '2026-01-02', 9], ['c', '2026-01-01', 7]].map(([id, published, views]) => ({
    id, published, views, title: '', channelTitle: '', seconds: 600, live: 'none', embeddable: true, sources: [],
  }));
  const ids = (options) => selectVideos(videos, options).map((v) => v.id).join('');
  assert.equal(ids({ sort: 'date' }), 'abc');
  assert.equal(ids({ sort: 'views' }), 'bca');
  const order = new Map();
  extendOrder(order, ['c', 'a'], () => 0.5);
  extendOrder(order, ['a', 'b', 'c'], () => 0);
  assert.equal(ids({ sort: 'shuffle', order }).at(-1), 'b');
});
