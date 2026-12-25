import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASELINE_AGE_YEARS,
  BASELINE_LIFESPAN_YEARS,
  MINUTES_PER_YEAR,
  createInitialState,
  applyAction,
  tickSurvival,
  getAvatarStage,
  formatLifeExpectancy,
  formatMinutesDelta,
} from '../src/engine.js';

test('initial state starts healthy at age 25 with 80y life expectancy', () => {
  const s = createInitialState('sandbox');
  assert.equal(s.mode, 'sandbox');
  assert.equal(s.status, 'alive');
  assert.equal(s.currentAgeYears, BASELINE_AGE_YEARS);
  assert.equal(s.lifeExpectancyMinutes, BASELINE_LIFESPAN_YEARS * MINUTES_PER_YEAR);
  assert.equal(s.vitality, 100);
  assert.deepEqual(s.organs, { lungs: 100, liver: 100, heart: 100, brain: 100 });
  assert.equal(formatLifeExpectancy(s.lifeExpectancyMinutes), '80y 0d 0h 0m');
});

test('applying cigarette subtracts 20 min, damages lungs/heart, and does not mutate previous state', () => {
  const s0 = createInitialState('sandbox');
  const { state: s1, event } = applyAction(s0, 'cigarette', 1);
  assert.equal(s0.organs.lungs, 100);
  assert.equal(s1.minutesLost, 20);
  assert.equal(s1.lifeExpectancyMinutes, s0.lifeExpectancyMinutes - 20);
  assert.ok(s1.organs.lungs < 100);
  assert.ok(s1.organs.heart < 100);
  assert.equal(s1.counts.cigarette, 1);
  assert.equal(event.actionId, 'cigarette');
  assert.equal(event.minutesDelta, -20);
});

test('Review Focus #1: 365x spam clamps organs to [0, 100], never produces negative/NaN life expectancy, and ignores actions after collapse', () => {
  let s = createInitialState('sandbox');
  for (let i = 0; i < 50; i++) {
    s = applyAction(s, 'liquor', 365).state;
  }
  assert.equal(s.status, 'collapsed');
  for (const val of Object.values(s.organs)) {
    assert.ok(val >= 0 && val <= 100 && Number.isFinite(val));
  }
  assert.ok(s.lifeExpectancyMinutes >= 0 && Number.isFinite(s.lifeExpectancyMinutes));

  const snapshot = structuredClone(s);
  const after = applyAction(s, 'cigarette', 10);
  assert.equal(after.event, null);
  assert.deepEqual(after.state, snapshot);
});

test('Review Focus #2: sandbox rejects recovery actions and tickSurvival is a no-op in sandbox mode', () => {
  const s0 = createInitialState('sandbox');
  const res = applyAction(s0, 'exercise', 1);
  assert.equal(res.event, null);
  assert.deepEqual(res.state, s0);
  assert.deepEqual(tickSurvival(s0, 5), s0);
});

test('Review Focus #3: survival recovery cannot heal past permanent scar ceiling or 100', () => {
  let s = createInitialState('survival');
  s = applyAction(s, 'cigarette', 10).state;
  const damagedLungs = s.organs.lungs;
  assert.ok(s.scars.lungs > 0);
  for (let i = 0; i < 20; i++) {
    s = applyAction(s, 'exercise', 1).state;
  }
  assert.ok(s.organs.lungs > damagedLungs);
  assert.ok(s.organs.lungs <= 100 - s.scars.lungs + 1e-6);
  assert.ok(s.organs.lungs < 100);
});

test('survival mode advances age, raises stress, and wins at age 80 if alive', () => {
  let s = createInitialState('survival');
  s = tickSurvival(s, 2);
  assert.ok(s.currentAgeYears > BASELINE_AGE_YEARS);
  assert.ok(s.stress > 20);

  // Fast-forward cleanly with low stress
  s = { ...s, currentAgeYears: 79.8, stress: 10 };
  s = tickSurvival(s, 2);
  assert.equal(s.status, 'survived');
  assert.equal(s.currentAgeYears, 80);
});

test('avatar visual stage progresses from 0 (Thriving) to 4 (Collapsed) and duration formatting is human-readable', () => {
  const healthy = createInitialState('sandbox');
  assert.equal(getAvatarStage(healthy).stage, 0);

  let degraded = healthy;
  for (let i = 0; i < 12; i++) degraded = applyAction(degraded, 'cigarette', 1).state;
  assert.ok(getAvatarStage(degraded).stage >= 1);

  const collapsed = applyAction(healthy, 'liquor', 365).state;
  assert.equal(getAvatarStage(collapsed).stage, 4);
  assert.equal(getAvatarStage(collapsed).collapsed, true);
  assert.equal(getAvatarStage(collapsed).postureDeg, 0);

  assert.equal(formatMinutesDelta(-20), '-20m');
  assert.equal(formatMinutesDelta(-200), '-3h 20m');
  assert.equal(formatMinutesDelta(-7300), '-5d 1h');
  assert.equal(formatMinutesDelta(35), '+35m');
});

test('tickSurvival is invariant to small timestep granularity (no rounding freeze or drift)', () => {
  let fine = createInitialState('survival');
  for (let i = 0; i < 100; i++) {
    fine = tickSurvival(fine, 0.1);
  }
  let coarse = createInitialState('survival');
  coarse = tickSurvival(coarse, 5);
  coarse = tickSurvival(coarse, 5);

  assert.ok(Math.abs(fine.currentAgeYears - 29.5) < 0.01, `expected ~29.5, got ${fine.currentAgeYears}`);
  assert.ok(Math.abs(fine.currentAgeYears - coarse.currentAgeYears) < 0.01);
  assert.ok(Math.abs(fine.stress - coarse.stress) < 0.01);

  // High-stress chronic organ decay must not freeze at 60fps
  let stressedFine = { ...createInitialState('survival'), stress: 98 };
  for (let i = 0; i < 60; i++) {
    stressedFine = tickSurvival(stressedFine, 1 / 60);
  }
  assert.ok(stressedFine.organs.heart < 99.0, `expected heart decay at 60fps, got ${stressedFine.organs.heart}`);
  assert.ok(stressedFine.organs.brain < 99.0, `expected brain decay at 60fps, got ${stressedFine.organs.brain}`);
});
