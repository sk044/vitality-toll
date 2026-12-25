# Vitality Toll Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deploy **Vitality Toll**, a research-backed animated health-degradation avatar game hosted strictly on GitHub Pages (`https://sk044.github.io/vitality-toll/`).

**Architecture:** Zero-build static web app using native ES modules (`src/data.js`, `src/engine.js`, `src/avatar.js`, `src/particles.js`, `src/audio.js`, `src/main.js`), an inline animated SVG character with toggleable X-Ray organ layer, an overlaid HTML5 Canvas particle system, and procedural Web Audio SFX. Pure simulation logic lives in `src/data.js` and `src/engine.js` so Node's built-in test runner (`node --test`) verifies all math, rules, and edge cases directly.

**Tech Stack:** HTML5, CSS3, Vanilla ES Modules (no bundler), SVG, Canvas 2D, Web Audio API, Node 26 `node --test`, GitHub Pages (`gh` CLI).

**Spec:** `docs/superpowers/specs/2026-12-26-vitality-toll-design.md`

## Global Constraints
- Hosted strictly on `https://sk044.github.io/vitality-toll/` (separate public repo `sk044/vitality-toll`; do NOT touch `sk044/sk044.github.io`).
- All local asset URLs in HTML/CSS/JS must be strictly relative (`./styles.css`, `./src/main.js`) with zero external runtime CDN dependencies.
- Pure research values must match the spec table verbatim (`cigarette: -20`, `beer: -15`, `liquor: -25`, `vape: -8`, `fast_food: -36`, `soda: -14`, `sedentary: -22`, `all_nighter: -45`, `water: +5`, `exercise: +35`, `healthy_meal: +25`, `sleep: +30`).
- Test runner command: `~/.nvm/versions/node/v26.15.0/bin/node --test tests/*.test.js`.
- Responsive and playable on desktop (1280×800) and mobile (375×812).

## Review Focus
1. **Spam-clicking / large multiplier overflow (`365×`):** Organ health must stay clamped to `[0, 100]`, life expectancy must never become negative or `NaN`, and once collapsed (`status !== 'alive'`) further action calls must be ignored cleanly without mutating state.
2. **Mode switching mid-session:** Switching between `sandbox` and `survival` must reset state cleanly and never allow Survival-only recovery actions in `sandbox` mode or let the Survival stress clock run while in `sandbox` mode.
3. **Chronic organ scarring cap in Survival Mode:** Repeated healthy recovery actions must never restore organs above their permanent scar ceiling (`100 - organScar`) or above `100`, so heavy vice abuse always leaves lasting damage.
4. **AudioContext autoplay & missing API resilience:** Calling audio SFX before user unlock, when muted, or when `AudioContext` is absent must never throw errors or block gameplay.
5. **GitHub Pages subpath & relative asset paths:** No leading-slash `/src/` or `/styles.css` references anywhere in `index.html` or `src/`, verified by automated test and headless Chrome rendering over a subpath.

## File Structure
- `package.json` — Minimal `"type": "module"` manifest so Node executes ES module imports identically to browsers (no runtime dependencies).
- `src/data.js` — Research-backed `ACTIONS`, `VICE_IDS`, `RECOVERY_IDS`, `ORGANS`, `DOSE_MULTIPLIERS`, and `SOURCES` catalog.
- `src/engine.js` — Pure simulation state machine: `createInitialState`, `applyAction`, `tickSurvival`, `getAvatarStage`, `formatLifeExpectancy`, `formatMinutesDelta`.
- `src/avatar.js` — SVG character & X-Ray organ renderer/controller (`renderAvatar`, `updateAvatarVisuals`, `triggerActionPose`).
- `src/particles.js` — Canvas 2D particle emitter (`createParticleSystem`) for smoke, bubbles, stars, grease, sparks, Zzz, and recovery sparkles.
- `src/audio.js` — Procedural Web Audio API synthesizer (`createAudioEngine`) with mute control and graceful fallback.
- `src/main.js` — DOM bindings, HUD updates, mode switch, dose multiplier, hotkeys, timeline log, End-of-Life/Victory modal, Science & Sources modal, and `requestAnimationFrame` loop.
- `index.html` — Semantic app shell with HUD, SVG/Canvas stage, Action Deck, log, and modals.
- `styles.css` — Dark clinical/arcade styling, responsive layout, X-Ray mode styling, and CSS keyframe animations.
- `tests/data.test.js`, `tests/engine.test.js`, `tests/static-paths.test.js` — Automated unit and static-integrity test suites.

---

### Task 1: Project Manifest & Research Catalog (`src/data.js`)

**Files:**
- Create: `package.json`
- Create: `src/data.js`
- Test: `tests/data.test.js`

**Interfaces:**
- Produces:
  - `ORGANS`: `readonly ['lungs', 'liver', 'heart', 'brain']`
  - `DOSE_MULTIPLIERS`: `readonly [{ value: 1, label: '1× Single' }, { value: 10, label: '10× Binge' }, { value: 365, label: '365× 1-Yr Daily' }]`
  - `ACTIONS`: `Record<string, ActionDef>` where `ActionDef` has `{ id, name, category: 'vice'|'recovery', icon, hotkey, minutesDelta, organDelta: { lungs, liver, heart, brain }, stressDelta, scarRate, effect, summary, sourceId }`
  - `VICE_IDS`: `readonly string[]` (8 vices)
  - `RECOVERY_IDS`: `readonly string[]` (4 recovery items)
  - `SOURCES`: `Record<string, { id, title, authors, journal, year, finding, disclaimer? }>`

- [ ] **Step 1: Create `package.json` with `"type": "module"` and test script**

Create `package.json` containing `"name": "vitality-toll"`, `"private": true`, `"type": "module"`, and `"scripts": { "test": "node --test tests/*.test.js" }`.

- [ ] **Step 2: Write the failing test `tests/data.test.js`**

```js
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
```

- [ ] **Step 3: Run test to verify it fails**

Run: `~/.nvm/versions/node/v26.15.0/bin/node --test tests/data.test.js`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `../src/data.js`

- [ ] **Step 4: Implement `src/data.js`**

Define `ORGANS`, `DOSE_MULTIPLIERS`, `SOURCES` (full citations for UCL 2024–2025 *Addiction*, Wood et al. *The Lancet* 2018 / Spiegelhalter, Stylianou et al. *Nature Food* 2021 HENI, Veerman et al. *BJSM* 2012, CDC/AHA vaping & sleep reviews, clinical hydration/exercise), and `ACTIONS` with exact spec `minutesDelta`, calibrated per-click `organDelta` values (e.g., cigarette hits lungs `-4`, heart `-1.5`, brain `-0.5`, liver `-0.2`; beer hits liver `-3.5`, brain `-1.5`, heart `-1`; liquor hits liver `-5.5`, brain `-3`, heart `-2`), `stressDelta` (vices reduce stress `-8` to `-18` except sedentary/all-nighter; recovery reduces stress cleanly), `scarRate` (fraction of vice organ damage that becomes permanent scar, e.g., `0.25–0.35`), unique hotkeys (`1`–`8` for vices, `q`,`w`,`e`,`r` for recovery), and effect identifiers.

- [ ] **Step 5: Run test to verify it passes**

Run: `~/.nvm/versions/node/v26.15.0/bin/node --test tests/data.test.js`
Expected: PASS (2/2 tests)

- [ ] **Step 6: Commit**

```bash
git add package.json src/data.js tests/data.test.js
git commit -m "feat: add researched health degradation catalog and sources"
```

---

### Task 2: Pure Game Simulation Engine (`src/engine.js`)

**Files:**
- Create: `src/engine.js`
- Test: `tests/engine.test.js`

**Interfaces:**
- Consumes: `ACTIONS`, `ORGANS` from `./data.js`
- Produces:
  - `BASELINE_AGE_YEARS = 25`
  - `BASELINE_LIFESPAN_YEARS = 80`
  - `MINUTES_PER_YEAR = 525600` (`365 * 24 * 60`)
  - `createInitialState(mode?: 'sandbox' | 'survival'): GameState`
  - `applyAction(state: GameState, actionId: string, multiplier?: number): { state: GameState, event: ActionEvent | null }`
  - `tickSurvival(state: GameState, dtSeconds: number): GameState`
  - `getAvatarStage(state: GameState): AvatarVisualState`
  - `formatLifeExpectancy(totalMinutes: number): string`
  - `formatMinutesDelta(minutes: number): string`

- [ ] **Step 1: Write the failing test `tests/engine.test.js`**

```js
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

  assert.equal(formatMinutesDelta(-20), '-20m');
  assert.equal(formatMinutesDelta(-200), '-3h 20m');
  assert.equal(formatMinutesDelta(-7300), '-5d 1h');
  assert.equal(formatMinutesDelta(35), '+35m');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `~/.nvm/versions/node/v26.15.0/bin/node --test tests/engine.test.js`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `../src/engine.js`

- [ ] **Step 3: Implement `src/engine.js`**

Implement all exported constants and pure functions:
- `createInitialState(mode = 'sandbox')`: initializes `mode`, `status: 'alive'`, `currentAgeYears: 25`, `targetAgeYears: 80`, `lifeExpectancyMinutes: 80 * 525600`, `minutesLost: 0`, `minutesGained: 0`, `organs: { lungs: 100, liver: 100, heart: 100, brain: 100 }`, `scars: { lungs: 0, liver: 0, heart: 0, brain: 0 }`, `vitality: 100`, `stress: 20`, `counts: {}`, `log: []`, `collapseCause: null`.
- `applyAction(state, actionId, multiplier = 1)`: rejects if `state.status !== 'alive'`, unknown `actionId`, or `action.category === 'recovery' && state.mode !== 'survival'`. Uses `Math.max(1, Math.floor(multiplier))` (in `survival`, recovery actions always apply at `1×` so players cannot exploit `365×` instant healing!). Applies organ delta scaled by multiplier (clamped to `[0, 100 - scars[organ]]`), accumulates permanent `scars[organ]` on vice damage (`Math.abs(delta) * action.scarRate`, capped at `85`), adjusts `lifeExpectancyMinutes` clamped at `>= 0`, recalculates `vitality` as weighted mean of organs (min-organ penalty so one failing organ pulls vitality down sharply), updates `stress` clamped to `[0, 100]`, checks collapse (`minOrgan <= 0` or `vitality <= 0` or `lifeExpectancyMinutes <= state.currentAgeYears * MINUTES_PER_YEAR`), appends log entry (capped to 40).
- `tickSurvival(state, dtSeconds)`: no-op if `mode !== 'survival' || status !== 'alive' || dtSeconds <= 0`. Advances `currentAgeYears` by `dtSeconds * 0.45`, raises `stress` by `dtSeconds * 3.8` (clamped `0..100`); if `stress >= 95`, applies light chronic heart/brain strain; checks collapse first, then win if `currentAgeYears >= targetAgeYears` (`currentAgeYears = targetAgeYears`, `status = 'survived'`).
- `getAvatarStage(state)`: maps `status === 'collapsed'` → stage 4, else vitality `>= 80` → 0 (`Thriving`), `>= 55` → 1 (`Strained`), `>= 30` → 2 (`Degraded`), `> 0` → 3 (`Critical`). Computes interpolated `skinColor`, `postureDeg`, `eyeBagOpacity`, `breathRateSec`, `heartBpm`, `lungColor`, `liverColor`, `brainGlow`, `hairOpacity`.
- `formatLifeExpectancy` and `formatMinutesDelta`: clean deterministic formatters returning `Xy Yd Zh Wm` and compact signed deltas (`-20m`, `-3h 20m`, `-5d 1h`, `-1y 12d`, `+35m`).

- [ ] **Step 4: Run test to verify it passes**

Run: `~/.nvm/versions/node/v26.15.0/bin/node --test tests/engine.test.js`
Expected: PASS (all tests green)

- [ ] **Step 5: Commit**

```bash
git add src/engine.js tests/engine.test.js
git commit -m "feat: implement pure game simulation engine with tests"
```

---

### Task 3: Procedural Web Audio Synthesizer & Canvas Particle System (`src/audio.js`, `src/particles.js`)

**Files:**
- Create: `src/audio.js`
- Create: `src/particles.js`
- Test: `tests/audio.test.js`

**Interfaces:**
- Produces in `src/audio.js`:
  - `createAudioEngine({ AudioContextClass }?: { AudioContextClass?: typeof AudioContext }): { isMuted(): boolean, setMuted(muted: boolean): void, toggleMute(): boolean, playEffect(effectName: string): void, playCollapse(): void, playVictory(): void }`
- Produces in `src/particles.js`:
  - `createParticleSystem(canvas: HTMLCanvasElement): { resize(): void, emit(effectName: string, origin?: { x: number, y: number }): void, step(dt: number): void, clear(): void, count(): number }`

- [ ] **Step 1: Write the failing test `tests/audio.test.js` (Review Focus #4)**

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `~/.nvm/versions/node/v26.15.0/bin/node --test tests/audio.test.js`
Expected: FAIL with `ERR_MODULE_NOT_FOUND`

- [ ] **Step 3: Implement `src/audio.js` and `src/particles.js`**

- `src/audio.js`: Lazily instantiates `AudioContext` on first unmuted `play*` call inside `try/catch`; synthesizes distinct short envelopes for `'smoke'` (filtered white-noise inhale + cough), `'vapor'` (soft air hiss), `'gulp'` (bubbly pitch sweep), `'shot'` (sharp clink + low thud), `'crunch'` (short noise bursts), `'fizz'` (high crackle + jitter beep), `'slump'` (descending groan tone), `'yawn'` (slow descending sine), `'heal'` (warm major arpeggio chime), `playCollapse()` (hospital flatline tone), `playVictory()` (bright triumphant triad).
- `src/particles.js`: Manages capped array (`max 180`) of lightweight particles rendered onto the stage `<canvas>` with `devicePixelRatio` scaling: rising translucent smoke rings (`smoke`), cool blue vapor puffs (`vapor`), amber bubbles + spinning stars (`gulp`/`shot`), grease/crumb drops (`crunch`), neon sparks (`fizz`), floating `Z` glyphs (`yawn`/`slump`), and shimmering emerald/cyan droplets (`heal`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `~/.nvm/versions/node/v26.15.0/bin/node --test tests/audio.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/audio.js src/particles.js tests/audio.test.js
git commit -m "feat: add procedural Web Audio SFX and canvas particle system"
```

---

### Task 4: Animated SVG Avatar & X-Ray Organ Renderer (`src/avatar.js`)

**Files:**
- Create: `src/avatar.js`

**Interfaces:**
- Consumes: `AvatarVisualState` from `src/engine.js`
- Produces:
  - `renderAvatar(container: HTMLElement): AvatarHandle`
  - `updateAvatarVisuals(handle: AvatarHandle, visual: AvatarVisualState, state: GameState): void`
  - `setXrayMode(handle: AvatarHandle, enabled: boolean): void`
  - `triggerActionPose(handle: AvatarHandle, actionId: string): void`

- [ ] **Step 1: Implement `src/avatar.js`**

Build a crisp, expressive, anatomically readable full-body SVG (`viewBox="0 0 320 440"`) with named groups:
- Outer shadow + body rig (`#rig`) that tilts with posture slouch (`postureDeg`), sways when dizzy, cough-shakes on smoking, and topples smoothly on collapse.
- Head group: hair tuft (fades/thins with damage), skin-colored head, ears, expressive eyes (auto-blink CSS animation, reddened sclera on alcohol/sleep debt, `× ×` eyes on collapse, dynamic under-eye bags opacity), dynamic mouth path (confident smile → flat → grimace → gasping/open on collapse), rosy/pale cheeks, sweat drop indicator at critical stage.
- Torso & limbs: breathing chest animation driven by `--breath-duration`, animated right hand holding temporary prop SVG icon during action pose (glowing cigarette, beer mug, shot glass, burger, soda can, water bottle).
- X-Ray layer (`#xray-layer`, toggled smoothly via CSS opacity + cyan scanline glow): subtle translucent ribcage & skull outline framing 4 animated organs:
  - **Brain** (`#organ-brain`): dual lobes + pulsing neural spark paths that dim as `organs.brain` drops.
  - **Lungs** (`#organ-lungs`): left & right lung silhouettes with bronchial tree, expanding at `--breath-duration`, shifting from healthy rose pink `#ff7b9c` to smoky grey to tar-charcoal `#2b2829` with visible tar spots appearing as `organs.lungs` falls.
  - **Heart** (`#organ-heart`): anatomical stylized heart pulsing at `--heart-duration` (`60 / heartBpm`), glowing strained red/amber as `organs.heart` falls.
  - **Liver** (`#organ-liver`): right-side wedge lobe shifting from healthy terracotta `#a84438` → enlarged fatty ochre `#c9a23b` → scarred dull olive `#6d5c3b` with scar lines appearing as `organs.liver` falls.
- `triggerActionPose(handle, actionId)`: briefly applies CSS reaction class (`pose-cough`, `pose-wobble`, `pose-jitter`, `pose-slump`, `pose-heal`) and displays matching hand prop for `900ms`, clearing any prior timeout cleanly.

- [ ] **Step 2: Syntax-check module with Node**

Run: `~/.nvm/versions/node/v26.15.0/bin/node --check src/avatar.js`
Expected: exit code 0 (no syntax errors)

- [ ] **Step 3: Commit**

```bash
git add src/avatar.js
git commit -m "feat: create animated SVG avatar with live X-ray organ view"
```

---

### Task 5: Game UI Shell, Styling & Main Controller (`index.html`, `styles.css`, `src/main.js`)

**Files:**
- Create: `index.html`
- Create: `styles.css`
- Create: `src/main.js`
- Test: `tests/static-paths.test.js`

**Interfaces:**
- Consumes: `src/data.js`, `src/engine.js`, `src/avatar.js`, `src/particles.js`, `src/audio.js`
- Produces: Complete playable single-page web application at `index.html`

- [ ] **Step 1: Write the failing static integrity test `tests/static-paths.test.js` (Review Focus #5)**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Review Focus #5: index.html uses strictly relative asset paths and zero external CDN links', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/src\/main\.js"/);
  assert.doesNotMatch(html, /(?:href|src)="\/(?!\/)/, 'found root-relative path that breaks on github.io subpath');
  assert.doesNotMatch(html, /https?:\/\/(?:cdn|unpkg|cdnjs|fonts\.googleapis)/i, 'found external CDN dependency');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `~/.nvm/versions/node/v26.15.0/bin/node --test tests/static-paths.test.js`
Expected: FAIL with `ENOENT` for `index.html`

- [ ] **Step 3: Build `index.html`, `styles.css`, and `src/main.js`**

- `index.html`:
  - Top bar: App title (`VITALITY TOLL`), Mode segmented switch (`Sandbox` | `Survival`), `X-Ray View` toggle button, `Sound` mute toggle button, `Science & Sources` button, `Reset` button.
  - Main 3-column desktop / stacked mobile layout:
    - Left panel: **Life Expectancy HUD** (large monospace countdown `80y 0d 0h 0m`, total lost/gained badge, Survival Age + Stress progress bars when in Survival Mode), **4 Organ Health Bars** (Lungs, Liver, Heart, Brain with percentage + permanent scar indicator), and **Activity Log** (live scrolling timeline).
    - Center stage: Animated SVG Avatar container + Canvas particle overlay + Floating `+`/`-` delta callouts + Stage status pill (`Stage 0: Thriving` → `Collapsed`) + quick X-Ray toggle badge.
    - Right panel: **Action Deck** with Dose Multiplier toggle (`1× Single` | `10× Binge` | `365× 1-Yr Daily`), 8 Vice buttons (each showing icon, name, exact minute cost, primary organs, hotkey badge), and (visible in Survival Mode) 4 Healthy Recovery buttons.
  - Modals:
    - **End-of-Life / Survival Victory Modal**: dramatic summary showing cause of collapse (or Age 80 Victory!), total time lost/gained, top habits consumed, final organ report, and `Play Again` button.
    - **Science & Sources Modal**: clean readable table of every habit's estimate, organ impacts, full study citations, and the explicit educational note that these are population-level averages rather than literal countdown timers.
- `styles.css`:
  - Sleek dark bio-arcade aesthetic (`#0b101b` canvas, frosted slate panels, crisp neon cyan X-ray mode, crimson danger pulses, emerald recovery glows), smooth CSS keyframes for breathing, heartbeat, blink, cough-shake, alcohol wobble, caffeine jitter, floating callouts, and responsive breakpoints down to `375px`.
- `src/main.js`:
  - Initializes state, avatar, particles, audio; renders action buttons dynamically from `ACTIONS`; handles button clicks, keyboard hotkeys (`1–8`, `Q/W/E/R`, `X` for X-Ray, `M` for Mute, `Escape` for modals); runs single `requestAnimationFrame` loop driving particles and (only when `state.mode === 'survival' && !modalOpen`) `tickSurvival`; spawns floating callout text (`-20m • Lungs`) over the avatar on each action; cleans up timers on mode switch & reset.

- [ ] **Step 4: Run all tests**

Run: `~/.nvm/versions/node/v26.15.0/bin/node --test tests/*.test.js`
Expected: PASS (all test files green)

- [ ] **Step 5: Commit**

```bash
git add index.html styles.css src/main.js tests/static-paths.test.js
git commit -m "feat: build Vitality Toll UI, animations, and controller"
```

---

### Task 6: Visual Browser Verification & GitHub Pages (`github.io`) Deployment

**Files:**
- Create: `README.md`

**Interfaces:**
- Consumes: Complete working web app at repository root
- Produces: Live deployed GitHub Pages site at `https://sk044.github.io/vitality-toll/`

- [ ] **Step 1: Verify locally under a `/vitality-toll/` subpath using Python HTTP server + headless Chrome**

Serve the repo locally, open in headless `google-chrome` at both desktop (`1280×800`) and mobile (`375×812`) viewports, capture screenshots to inspect visually with `read_file`, and confirm zero console errors and zero broken assets.

- [ ] **Step 2: Write concise `README.md` with live link, controls, and research sources**

Document gameplay modes, hotkeys, research citations, and test command.

- [ ] **Step 3: Commit `README.md`**

```bash
git add README.md
git commit -m "docs: add README with gameplay guide and research citations"
```

- [ ] **Step 4: Create public GitHub repo `sk044/vitality-toll`, push `main`, and enable GitHub Pages**

Run:
- `gh repo create sk044/vitality-toll --public --source=. --remote=origin --push`
- Enable GitHub Pages on branch `main` root `/` via `gh api repos/sk044/vitality-toll/pages -X POST -f source[branch]=main -f source[path]=/`
- Poll `gh api repos/sk044/vitality-toll/pages` and `curl -fsSI https://sk044.github.io/vitality-toll/` until HTTP 200 confirms the live `github.io` deployment is serving the app!

- [ ] **Step 5: Run final test suite & verify live `https://sk044.github.io/vitality-toll/`**

Confirm all automated tests pass and the live GitHub Pages URL returns HTTP 200 with the expected title `Vitality Toll`.
