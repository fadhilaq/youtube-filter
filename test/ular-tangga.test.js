import test from 'node:test';
import assert from 'node:assert/strict';
import { SIZES, makeBoard, jumpAt, cellAt, coordOf, cellAfterChallenge, cellAfterRoll } from '../ular-tangga/js/board.js';
import { SKILLS, DEFAULT_FAMILY, makeChallenge, nextSkill } from '../ular-tangga/js/challenges.js';
import { hasArt } from '../ular-tangga/js/art.js';

test('boards number back and forth, and no jump leads into another', () => {
  for (const size of SIZES) {
    const board = makeBoard(size);
    for (let n = 1; n <= board.last; n++) assert.equal(cellAt(size, coordOf(size, n)), n);
    const ends = [...board.ladders, ...board.snakes].flatMap(j => [j.from, j.to]);
    assert.equal(new Set(ends).size, ends.length);
    assert.ok(!ends.includes(1) && !ends.includes(board.last));
    assert.ok(board.ladders.every(j => j.to > j.from));
    assert.ok(board.snakes.every(j => j.to < j.from));
  }
});

test('ladder: fail goes back down; snake: success goes back up', () => {
  const board = makeBoard(5);
  const ladder = jumpAt(board, board.ladders[0].from);
  const snake = jumpAt(board, board.snakes[0].from);
  assert.equal(cellAfterChallenge(ladder, true), ladder.to);
  assert.equal(cellAfterChallenge(ladder, false), ladder.from);
  assert.equal(cellAfterChallenge(snake, true), snake.from);
  assert.equal(cellAfterChallenge(snake, false), snake.to);
  assert.equal(cellAfterRoll(board, 23, 6), 25);
});

test('every challenge at every level is solvable and has pictures', () => {
  const family = DEFAULT_FAMILY.map((m, i) => ({ ...m, name: i % 2 ? 'Sari' : '' }));
  for (const { id, art, about } of SKILLS) {
    assert.ok(hasArt(art) && about.length === 3);
    for (const level of [0, 1, 2]) {
      for (let i = 0; i < 300; i++) {
        const c = makeChallenge(id, level, { family: i % 2 ? family : DEFAULT_FAMILY });
        assert.ok(c.prompt && !c.prompt.includes('undefined'));
        for (const o of [...c.options, ...(c.stimulus || []), c]) if (o.art) assert.ok(hasArt(o.art), o.art);
        if (c.kind === 'choice') {
          assert.ok(c.options.length >= 2);
          assert.equal(c.options.filter(o => o.ok).length, 1);
          assert.equal(new Set(c.options.map(o => o.label)).size, c.options.length);
        }
        if (c.kind === 'order') {
          assert.deepEqual(c.options.map(o => o.rank).sort(), c.options.map((_, n) => n));
          assert.ok(c.options.some((o, n) => o.rank !== n));
        }
      }
    }
  }
});

test('only skills that are switched on are used, without repeats when possible', () => {
  const skills = Object.fromEntries(SKILLS.map(s => [s.id, { on: ['warna', 'angka'].includes(s.id), level: 0 }]));
  for (let i = 0; i < 50; i++) assert.equal(nextSkill(skills, 'warna'), 'angka');
  skills.angka.on = false;
  assert.equal(nextSkill(skills, 'warna'), 'warna');
});
