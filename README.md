# Vitality Toll

An interactive, research-backed animated web game where pressing habit buttons (cigarettes, beer, hard liquor, vaping, fast food, sugary energy drinks, prolonged sitting, all-nighters) visibly degrades a live animated avatar and its internal X-ray organs.

**Live Game (GitHub Pages):** https://sk044.github.io/vitality-toll/

## Features
- **Expressive Animated Avatar:** Real-time breathing, blinking, posture slouch, skin tone shift, under-eye circles, bloodshot eyes, thinning hair, per-habit action props, canvas particle effects, and procedural Web Audio SFX.
- **Normal View ↔ X-Ray Organ View (`X`):** Inspect live **Lungs**, **Heart**, **Liver**, and **Brain** reacting to every action (tar spots, irregular/racing heartbeat, fatty/scarred liver, dimming neural activity).
- **Two Game Modes:**
  - **Sandbox Mode:** Stack vices with `1×` (Single), `10×` (Binge), or `365×` (1-Yr Daily Habit) dose multipliers and watch cumulative organ breakdown.
  - **Survival Mode:** Manage rising stress while aging from 25 to 80 using healthy recovery actions (`Water`, `30m Brisk Run`, `Nuts & Greens Meal`, `Full 8h Sleep`) while respecting permanent scar ceilings from prior vices.
- **Science & Sources Modal:** Full breakdown of the peer-reviewed epidemiological estimates behind every button (UCL/*Addiction* 2024–2025, Wood et al./*The Lancet* 2018 & Prof. David Spiegelhalter, Stylianou et al./*Nature Food* 2021 HENI, Veerman et al./*BJSM* 2012, CDC/AHA reviews).

## Controls
- `1`–`8`: Administer vices
- `Q`, `W`, `E`, `R`: Healthy recovery actions (Survival Mode)
- `X`: Toggle X-Ray Organ View
- `M`: Toggle Sound Mute
- `Esc`: Close modals

## Running Tests
```bash
node --test tests/*.test.js
```
