# Vitality Toll — Short Design Spec

**Date:** 2026-12-26  
**Target Hosting:** GitHub Pages only (`https://sk044.github.io/vitality-toll/`, separate public project repo so `sk044/sk044.github.io` stays untouched)

## Intent & Why
Make peer-reviewed public health statistics on everyday vices (cigarettes, beer, hard liquor, vaping, fast food, sugary drinks, sedentary hours, sleep deprivation) visceral, interactive, and immediately understandable by letting the player press buttons to administer habits to an animated avatar and watch the body and internal organs degrade in real time.

## Goals
- Research-backed numbers with transparent citations inside an in-game **Science & Sources** modal.
- Expressive, real-time animated full-body avatar that visibly degrades across 5 stages (posture, skin tone, eye bags, hair, breathing, facial expression, collapse).
- Instant **Normal View ↔ X-Ray Organ View** toggle showing live animated **Lungs, Liver, Heart, and Brain** responding to each vice.
- Clickable Action Deck + keyboard hotkeys with per-action animations, canvas particles, and synthesized Web Audio sound effects (with mute toggle).
- Two modes:
  - **Sandbox Mode** (default): pure degradation simulator with `1×` (Single), `10×` (Binge), and `365×` (1-Yr Daily Habit) dose multipliers so players can test one cigarette or a decade of habits in seconds.
  - **Survival Mode**: adds a rising Stress meter and healthy recovery actions (Water, Walk/Run, Healthy Meal, Sleep); vices give short-term stress relief while damaging organs, and the goal is to survive from age 25 to age 80.
- Dramatic End-of-Life / Victory summary modal with full habit breakdown and one-click Reset.
- 100% static client-side bundle hosted strictly on GitHub Pages (`github.io`).

## Non-Goals & Anti-Goals
- No backend server, database, accounts, or analytics tracking.
- No build toolchain requirement that complicates GitHub Pages deployment (zero-build ES modules).
- Anti-goal: presenting population-average statistical estimates as literal medical diagnoses (must include clear educational context in the Science & Sources modal).

## Constraints
- Hosted strictly on `https://sk044.github.io/vitality-toll/` (all asset paths strictly relative, no leading `/`).
- Zero external runtime CDN dependencies required for core gameplay (self-contained HTML/CSS/SVG/Canvas/Web Audio).
- Responsive layout usable on both desktop (1280×800) and mobile (375×812).
- Core game simulation engine (`src/engine.js`) and research catalog (`src/data.js`) must be pure ES modules covered by automated tests (`node --test`).

## Approaches Considered
1. **Static HTML5 / SVG Avatar + Canvas Particles + Pure ES Modules (Selected):** Zero build step, crisp scalable vector organs and body animations at any DPI, lightweight canvas particles, procedural Web Audio SFX, trivial one-push GitHub Pages hosting, and fast unit testing in Node.
2. **React + Vite + Bundled Sprite Sheets:** Adds build pipeline, GitHub Actions compilation overhead, and rigid sprite frames that cannot smoothly interpolate organ colors, breathing speed, and posture angles independently.
3. **Full 3D WebGL (Three.js):** Heavy asset downloads, poor readability for internal X-ray organs, and overkill for a snappy arcade-clinical simulator.

## Research Values Pinned by Spec
| Action ID | Label | Life Delta (min) | Primary Organs | Source |
| :--- | :--- | :---: | :--- | :--- |
| `cigarette` | Cigarette | `-20` | Lungs, Heart | UCL / *Addiction* (2024–2025) |
| `beer` | Pint of Beer | `-15` | Liver, Brain, Heart | Wood et al., *The Lancet* (2018) / Spiegelhalter |
| `liquor` | Hard Liquor Shot | `-25` | Liver, Brain, Heart | *The Lancet* (2018) & clinical toxicology |
| `vape` | Vape Session | `-8` | Lungs, Heart, Brain | CDC / AHA cardiovascular & lung reviews |
| `fast_food` | Fast Food / Processed Meat | `-36` | Heart, Liver | Stylianou et al., Univ. of Michigan *Nature Food* (2021) |
| `soda` | Sugary Soda / Energy Drink | `-14` | Heart, Liver, Brain | Univ. of Michigan HENI (2021) |
| `sedentary` | 1 Hr Screen / Sitting Binge | `-22` | Heart, Brain | Veerman et al., *BJSM* (2012) |
| `all_nighter` | All-Nighter (Sleep Debt) | `-45` | Brain, Heart | CDC / Sleep Research Society |
| `water` | Hydrate (Water) *(Survival)* | `+5` | Liver, Brain | General clinical hydration |
| `exercise` | 30m Brisk Run *(Survival)* | `+35` | Heart, Lungs, Brain | Physical activity longevity meta-analyses |
| `healthy_meal` | Nuts & Greens Meal *(Survival)* | `+25` | Heart, Liver | Stylianou et al., Univ. of Michigan *Nature Food* (2021) |
| `sleep` | Full 8h Sleep *(Survival)* | `+30` | Brain, Heart | CDC / Sleep Research Society |

## Left to the Builder
- Exact SVG path geometry, color palette accents, particle physics tuning, Web Audio oscillator envelopes, and organ damage scaling curve for satisfying visual progression.
