import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudioEngine } from '../src/audio.js';

test('Review Focus #4: audio engine safely no-ops without AudioContext and respects mute toggles', () => {
  const engine = createAudioEngine({ AudioContextClass: null });
  assert.equal(engine.isMuted(), false);
  assert.doesNotThrow(() => engine.playEffect('smoke'));
  assert.doesNotThrow(() => engine.playEffect('gulp'));
  assert.doesNotThrow(() => engine.playCollapse());
  assert.doesNotThrow(() => engine.playVictory());
  assert.equal(engine.toggleMute(), true);
  assert.equal(engine.isMuted(), true);
  engine.setMuted(false);
  assert.equal(engine.isMuted(), false);
});
