import test from 'node:test';
import assert from 'node:assert/strict';
import { addWatch, formatWatchTime, groupByDay, prune, totalSince } from '../js/history.js';

const video = (id) => ({ id, title: id, channelTitle: 'C', thumb: '' });
const at = (month, day, hour = 12) => new Date(2026, month - 1, day, hour);

test('watch time adds up per video and per day', () => {
  let h = addWatch([], video('a'), 60, at(3, 1, 23));
  h = addWatch(h, video('a'), 30, at(3, 2, 0));
  h = addWatch(h, video('b'), 10, at(3, 2, 1));
  h = addWatch(h, video('a'), 30, at(3, 2, 2));
  const days = groupByDay(h);
  assert.deepEqual(days.map((d) => [d.day, d.seconds]), [['2026-03-02', 70], ['2026-03-01', 60]]);
  assert.deepEqual(days[0].entries.map((e) => [e.id, e.seconds]), [['a', 60], ['b', 10]]);
  assert.equal(totalSince(h, 1, at(3, 2)), 70);
  assert.equal(totalSince(h, 7, at(3, 2)), 130);
  assert.equal(totalSince(h, 7, at(3, 8)), 70);
});

test('history is kept for 30 days', () => {
  const h = addWatch([], video('a'), 60, at(3, 1));
  assert.equal(prune(h, at(3, 30)).length, 1);
  assert.equal(prune(h, at(3, 31)).length, 0);
});

test('watch time reads naturally', () => {
  assert.deepEqual([0, 20, 60, 3600, 5400].map(formatWatchTime), ['0 min', 'under 1 min', '1 min', '1 h', '1 h 30 min']);
});
