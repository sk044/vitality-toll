import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, VICE_IDS, RECOVERY_IDS, ORGANS, DOSE_MULTIPLIERS, SOURCES } from '../src/data.js';

test('catalog contains all 8 vices and 4 recovery items with exact researched minute deltas', () => {
  assert.equal(VICE_IDS.length, 8);
  assert.equal(RECOVERY_IDS.length, 4);
  assert.deepEqual(ORGANS, ['lungs', 'liver', 'heart', 'brain']);
  assert.deepEqual(DOSE_MULTIPLIERS.map((d) => d.value), [1, 10, 365]);

  const expectedMinutes = {
    cigarette: -20,
    beer: -15,
    liquor: -25,
    vape: -8,
    fast_food: -36,
    soda: -14,
    sedentary: -22,
    all_nighter: -45,
    water: 5,
    exercise: 35,
    healthy_meal: 25,
    sleep: 30,
  };

  for (const [id, expected] of Object.entries(expectedMinutes)) {
    const action = ACTIONS[id];
    assert.ok(action, `missing action ${id}`);
    assert.equal(action.minutesDelta, expected, `minutesDelta mismatch for ${id}`);
    assert.ok(SOURCES[action.sourceId], `missing source ${action.sourceId} for ${id}`);
    for (const organ of ORGANS) {
      assert.equal(typeof action.organDelta[organ], 'number');
    }
  }
});

test('all action hotkeys are unique', () => {
  const keys = Object.values(ACTIONS).map((a) => a.hotkey.toLowerCase());
  assert.equal(new Set(keys).size, keys.length);
});
