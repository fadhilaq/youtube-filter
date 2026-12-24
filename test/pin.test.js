import test from 'node:test';
import assert from 'node:assert/strict';
import { checkPin, createPin } from '../js/pin.js';

test('PIN matches, and five wrong tries lock it for a minute', async () => {
  let record = await createPin('1234');
  assert.ok(!JSON.stringify(record.hash).includes('1234'));
  assert.equal((await checkPin(record, '1234', 0)).ok, true);
  for (let i = 0; i < 5; i++) {
    const result = await checkPin(record, '9999', 1000);
    assert.equal(result.ok, false);
    record = result.record;
  }
  assert.equal((await checkPin(record, '1234', 60_999)).ok, false);
  assert.equal((await checkPin(record, '1234', 61_000)).ok, true);
});
