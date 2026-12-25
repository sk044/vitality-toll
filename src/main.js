import {
  ACTIONS,
  VICE_IDS,
  RECOVERY_IDS,
  ORGANS,
  ORGAN_META,
  DOSE_MULTIPLIERS,
  SOURCES,
} from './data.js';
import {
  createInitialState,
  applyAction,
  tickSurvival,
  getAvatarStage,
  formatLifeExpectancy,
  formatMinutesDelta,
} from './engine.js';
import {
  renderAvatar,
  updateAvatarVisuals,
  setXrayMode,
  triggerActionPose,
  clearActionPose,
} from './avatar.js';
import { createParticleSystem } from './particles.js';
import { createAudioEngine } from './audio.js';

const els = {
  modeButtons: Array.from(document.querySelectorAll('[data-mode]')),
  btnXray: document.getElementById('btn-xray'),
  stageXrayChip: document.getElementById('stage-xray-chip'),
  btnMute: document.getElementById('btn-mute'),
  muteIcon: document.getElementById('mute-icon'),
  muteLabel: document.getElementById('mute-label'),
  btnSources: document.getElementById('btn-sources'),
  btnInstall: document.getElementById('btn-install'),
  btnReset: document.getElementById('btn-reset'),
  lifeClock: document.getElementById('life-clock'),
  vitalityPill: document.getElementById('vitality-pill'),
  timeLostBadge: document.getElementById('time-lost-badge'),
  timeGainedBadge: document.getElementById('time-gained-badge'),
  miniLifeClock: document.getElementById('mini-life-clock'),
  miniVitality: document.getElementById('mini-vitality'),
  miniLost: document.getElementById('mini-lost'),
  miniOrgans: {
    lungs: document.getElementById('mini-lungs'),
    liver: document.getElementById('mini-liver'),
    heart: document.getElementById('mini-heart'),
    brain: document.getElementById('mini-brain'),
  },
  survivalCard: document.getElementById('survival-card'),
  ageDisplay: document.getElementById('age-display'),
  ageBar: document.getElementById('age-bar'),
  stressDisplay: document.getElementById('stress-display'),
  stressBar: document.getElementById('stress-bar'),
  bpmReadout: document.getElementById('bpm-readout'),
  organBars: document.getElementById('organ-bars'),
  logCount: document.getElementById('log-count'),
  activityLog: document.getElementById('activity-log'),
  stageBadge: document.getElementById('stage-badge'),
  stageViewport: document.getElementById('stage-viewport'),
  avatarMount: document.getElementById('avatar-mount'),
  particleCanvas: document.getElementById('particle-canvas'),
  calloutLayer: document.getElementById('callout-layer'),
  multiplierGroup: document.getElementById('multiplier-group'),
  viceGrid: document.getElementById('vice-grid'),
  recoverySection: document.getElementById('recovery-section'),
  recoveryGrid: document.getElementById('recovery-grid'),
  endModal: document.getElementById('end-modal'),
  endModalBadge: document.getElementById('end-modal-badge'),
  endModalTitle: document.getElementById('end-modal-title'),
  endModalSubtitle: document.getElementById('end-modal-subtitle'),
  endModalStats: document.getElementById('end-modal-stats'),
  endModalHabits: document.getElementById('end-modal-habits'),
  btnPlayAgain: document.getElementById('btn-play-again'),
  btnInspectBody: document.getElementById('btn-inspect-body'),
  sourcesModal: document.getElementById('sources-modal'),
  btnCloseSources: document.getElementById('btn-close-sources'),
  sourcesTableWrap: document.getElementById('sources-table-wrap'),
  sourcesCitations: document.getElementById('sources-citations'),
};

let state = createInitialState('sandbox');
let selectedMultiplier = 1;
let xrayEnabled = false;
let endModalShown = false;
let endModalTimer = null;
let calloutSlot = 0;

const avatar = renderAvatar(els.avatarMount);
const particles = createParticleSystem(els.particleCanvas);
const audio = createAudioEngine();

function buildStaticUI() {
  // Organ bar skeleton
  els.organBars.innerHTML = ORGANS.map((organId) => {
    const meta = ORGAN_META[organId];
    return `
      <div class="organ-row" data-organ-row="${organId}">
        <div class="organ-row-head">
          <span>${meta.label}</span>
          <span>
            <strong id="organ-val-${organId}">100%</strong>
            <span id="organ-scar-${organId}" class="organ-scar-note"></span>
          </span>
        </div>
        <div class="organ-track">
          <div id="organ-fill-${organId}" class="organ-fill" style="width: 100%; background: ${meta.color};"></div>
          <div id="organ-scarbar-${organId}" class="organ-scar-cap" style="width: 0%;"></div>
        </div>
      </div>
    `;
  }).join('');

  // Dose multiplier buttons
  els.multiplierGroup.innerHTML = DOSE_MULTIPLIERS.map((d) => `
    <button type="button" class="seg-btn ${d.value === selectedMultiplier ? 'active' : ''}" data-mult="${d.value}">
      ${d.label}
    </button>
  `).join('');

  // Action buttons
  const renderActionCard = (actionId) => {
    const a = ACTIONS[actionId];
    const isRecovery = a.category === 'recovery';
    return `
      <button type="button" class="action-btn ${isRecovery ? 'recovery-btn' : ''}" data-action="${a.id}" title="${a.summary}">
        <div class="action-top">
          <span class="action-icon" aria-hidden="true">${a.icon}</span>
          <span class="action-hotkey">${a.hotkey}</span>
        </div>
        <span class="action-name">
          <span class="name-full">${a.name}</span>
          <span class="name-short">${a.shortName || a.name}</span>
        </span>
        <div class="action-meta">
          <span class="action-cost" data-cost-for="${a.id}">${formatMinutesDelta(a.minutesDelta)}</span>
          <span class="action-organs">${a.primaryOrgans.join(' · ')}</span>
        </div>
      </button>
    `;
  };

  els.viceGrid.innerHTML = VICE_IDS.map(renderActionCard).join('');
  els.recoveryGrid.innerHTML = RECOVERY_IDS.map(renderActionCard).join('');

  // Sources modal content
  const rows = Object.values(ACTIONS)
    .map((a) => {
      const src = SOURCES[a.sourceId];
      return `
        <tr>
          <td>${a.icon} <strong>${a.name}</strong></td>
          <td style="font-family: var(--font-mono); color: ${a.minutesDelta < 0 ? '#fda4af' : '#6ee7b7'}; font-weight: 700;">
            ${formatMinutesDelta(a.minutesDelta)}
          </td>
          <td style="text-transform: capitalize;">${a.primaryOrgans.join(', ')}</td>
          <td>${src.journal} (${src.year})</td>
        </tr>
      `;
    })
    .join('');

  els.sourcesTableWrap.innerHTML = `
    <table class="sources-table">
      <thead>
        <tr>
          <th>Habit / Action</th>
          <th>Est. Life Delta</th>
          <th>Primary Organs</th>
          <th>Primary Study</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  els.sourcesCitations.innerHTML = Object.values(SOURCES)
    .map((src) => `
      <div class="citation-item">
        <div class="citation-title">${src.title}</div>
        <div class="citation-meta">${src.authors} — <em>${src.journal}</em> (${src.year})</div>
        <div>${src.finding}</div>
      </div>
    `)
    .join('');
}

function updateActionCostLabels() {
  for (const id of VICE_IDS) {
    const el = document.querySelector(`[data-cost-for="${id}"]`);
    if (el) {
      el.textContent = formatMinutesDelta(ACTIONS[id].minutesDelta * selectedMultiplier);
    }
  }
}

function spawnCallout(text, isPositive) {
  const el = document.createElement('div');
  el.className = `floating-callout ${isPositive ? 'pos' : 'neg'}`;
  el.textContent = text;
  const slot = calloutSlot % 3;
  calloutSlot += 1;
  const offset = (slot - 1) * 32;
  el.style.left = `calc(50% + ${offset}px)`;
  el.style.top = `${22 + slot * 9}%`;
  els.calloutLayer.appendChild(el);
  setTimeout(() => el.remove(), 1180);
}

function showEndModal() {
  endModalTimer = null;
  if (state.status === 'alive' || endModalShown) return;
  endModalShown = true;

  const won = state.status === 'survived';
  els.endModalBadge.textContent = won ? 'LONGEVITY VICTORY' : 'CRITICAL COLLAPSE';
  els.endModalBadge.className = `modal-badge ${won ? 'modal-badge-win' : ''}`;
  els.endModalTitle.textContent = won
    ? 'You Reached Age 80!'
    : state.collapseCause || 'Body Collapsed';
  els.endModalSubtitle.textContent = won
    ? 'You balanced stress and healthy habits well enough to outlive the survival clock with vital organs intact.'
    : 'Cumulative organ strain pushed the body past its breaking point. Inspect the X-ray organs or reset to experiment again.';

  const totalActions = Object.values(state.counts).reduce((sum, n) => sum + n, 0);
  els.endModalStats.innerHTML = `
    <div class="stat-box">
      <div class="stat-label">Final Life Expectancy</div>
      <div class="stat-val">${formatLifeExpectancy(state.lifeExpectancyMinutes)}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Total Time Lost</div>
      <div class="stat-val" style="color: #fda4af;">${formatMinutesDelta(-state.minutesLost)}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Final Vitality</div>
      <div class="stat-val">${Math.round(state.vitality)}%</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Total Doses Administered</div>
      <div class="stat-val">${totalActions.toLocaleString()}</div>
    </div>
  `;

  const topHabits = Object.entries(state.counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([id, count]) => `${ACTIONS[id].icon} ${ACTIONS[id].name} ×${count.toLocaleString()}`)
    .join(' · ');
  els.endModalHabits.textContent = topHabits
    ? `Top habits: ${topHabits}`
    : 'No habits administered.';

  els.endModal.classList.remove('hidden');
}

function renderAll() {
  const visual = getAvatarStage(state);
  updateAvatarVisuals(avatar, visual, state);

  // Life clock & badges
  const formattedClock = formatLifeExpectancy(state.lifeExpectancyMinutes);
  const lostLabel =
    state.minutesLost > 0 ? `Lost: ${formatMinutesDelta(-state.minutesLost)}` : 'Lost: 0m';
  els.lifeClock.textContent = formattedClock;
  els.vitalityPill.textContent = `${Math.round(state.vitality)}% VITALITY`;
  els.timeLostBadge.textContent = lostLabel;
  if (els.miniLifeClock) els.miniLifeClock.textContent = formattedClock;
  if (els.miniVitality) els.miniVitality.textContent = `${Math.round(state.vitality)}%`;
  if (els.miniLost) els.miniLost.textContent = lostLabel;
  if (state.minutesGained > 0 || state.mode === 'survival') {
    els.timeGainedBadge.classList.remove('hidden');
    els.timeGainedBadge.textContent =
      state.minutesGained > 0 ? `Gained: ${formatMinutesDelta(state.minutesGained)}` : 'Gained: 0m';
  } else {
    els.timeGainedBadge.classList.add('hidden');
  }

  // Stage pill & BPM
  els.stageBadge.textContent = `Stage ${visual.stage} · ${visual.label}`;
  els.stageBadge.className = `stage-badge stage-${visual.stage}`;
  els.bpmReadout.textContent = visual.collapsed ? '♥ 0 BPM (FLATLINE)' : `♥ ${visual.heartBpm} BPM`;

  // Survival UI
  const isSurvival = state.mode === 'survival';
  els.survivalCard.classList.toggle('hidden', !isSurvival);
  els.recoverySection.classList.toggle('hidden', !isSurvival);
  if (isSurvival) {
    const pct = Math.min(100, Math.max(0, ((state.currentAgeYears - 25) / 55) * 100));
    els.ageDisplay.textContent = `Age ${state.currentAgeYears.toFixed(1)}`;
    els.ageBar.style.width = `${pct.toFixed(1)}%`;
    els.stressDisplay.textContent = `${Math.round(state.stress)}%`;
    els.stressBar.style.width = `${Math.round(state.stress)}%`;
  }

  // Organ bars
  for (const organId of ORGANS) {
    const val = Math.round(state.organs[organId]);
    const scar = Math.round(state.scars[organId]);
    const valEl = document.getElementById(`organ-val-${organId}`);
    const scarEl = document.getElementById(`organ-scar-${organId}`);
    const fillEl = document.getElementById(`organ-fill-${organId}`);
    const scarBarEl = document.getElementById(`organ-scarbar-${organId}`);
    if (valEl) valEl.textContent = `${val}%`;
    if (els.miniOrgans[organId]) els.miniOrgans[organId].textContent = `${val}%`;
    if (scarEl) scarEl.textContent = scar > 0 ? `(scar ${scar}%)` : '';
    if (fillEl) {
      fillEl.style.width = `${val}%`;
      fillEl.style.background =
        val <= 25 ? '#ef4444' : val <= 55 ? '#f59e0b' : ORGAN_META[organId].color;
    }
    if (scarBarEl) scarBarEl.style.width = `${scar}%`;
  }

  // Activity log
  els.logCount.textContent = `${state.log.length} recent`;
  if (state.log.length === 0) {
    els.activityLog.innerHTML =
      '<li class="log-empty">Press any habit button to test its real-world toll on the body.</li>';
  } else {
    els.activityLog.innerHTML = state.log
      .map(
        (entry) => `
        <li>
          <span>${entry.icon} ${entry.label}</span>
          <span class="${entry.minutesDelta < 0 ? 'log-delta-neg' : 'log-delta-pos'}">
            ${formatMinutesDelta(entry.minutesDelta)}
          </span>
        </li>
      `,
      )
      .join('');
  }

  // Disable action buttons when game over
  const disabled = state.status !== 'alive';
  document.querySelectorAll('[data-action]').forEach((btn) => {
    btn.disabled = disabled;
  });

  // Update mode active button styling
  els.modeButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === state.mode);
  });

  // Trigger end modal if newly ended
  if (state.status !== 'alive' && !endModalShown && !endModalTimer) {
    if (state.status === 'collapsed') {
      audio.playCollapse();
    } else if (state.status === 'survived') {
      audio.playVictory();
    }
    endModalTimer = setTimeout(showEndModal, 620);
  }
}

function handleAction(actionId) {
  const { state: nextState, event } = applyAction(state, actionId, selectedMultiplier);
  if (!event) return;
  state = nextState;

  if (event.collapsed) {
    clearActionPose(avatar);
  } else {
    triggerActionPose(avatar, event.actionId, event.pose);
  }
  particles.emit(event.effect);
  audio.playEffect(event.effect);

  const deltaText = formatMinutesDelta(event.minutesDelta);
  const organLabel = event.primaryOrgans[0]
    ? ORGAN_META[event.primaryOrgans[0]].label
    : 'Body';
  spawnCallout(`${deltaText} · ${organLabel}`, event.category === 'recovery');

  renderAll();
}

function resetGame(mode = state.mode) {
  const modeChanged = mode !== state.mode;
  if (endModalTimer) {
    clearTimeout(endModalTimer);
    endModalTimer = null;
  }
  clearActionPose(avatar);
  if (modeChanged) {
    selectedMultiplier = 1;
    els.multiplierGroup.querySelectorAll('[data-mult]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.mult) === selectedMultiplier);
    });
    updateActionCostLabels();
  }
  state = createInitialState(mode);
  endModalShown = false;
  els.endModal.classList.add('hidden');
  particles.clear();
  renderAll();
}

function toggleXray() {
  xrayEnabled = !xrayEnabled;
  setXrayMode(avatar, xrayEnabled);
  els.btnXray.setAttribute('aria-pressed', String(xrayEnabled));
  els.stageViewport.classList.toggle('xray-active', xrayEnabled);
  els.stageXrayChip.classList.toggle('active', xrayEnabled);
  els.stageXrayChip.textContent = xrayEnabled ? 'X-Ray Active' : 'Normal View';
}

function toggleMute() {
  const muted = audio.toggleMute();
  els.btnMute.setAttribute('aria-pressed', String(muted));
  els.muteIcon.textContent = muted ? '🔇' : '🔊';
  els.muteLabel.textContent = muted ? 'Muted' : 'Sound';
}

function isAnyModalOpen() {
  return (
    !els.endModal.classList.contains('hidden') ||
    !els.sourcesModal.classList.contains('hidden')
  );
}

function bindEvents() {
  els.modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.mode;
      if (nextMode !== state.mode) {
        resetGame(nextMode);
      }
    });
  });

  els.multiplierGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mult]');
    if (!btn) return;
    selectedMultiplier = Number(btn.dataset.mult) || 1;
    els.multiplierGroup.querySelectorAll('[data-mult]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.mult) === selectedMultiplier);
    });
    updateActionCostLabels();
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (btn && !btn.disabled) {
      handleAction(btn.dataset.action);
    }
  });

  els.btnXray.addEventListener('click', toggleXray);
  els.stageXrayChip.addEventListener('click', toggleXray);
  els.btnMute.addEventListener('click', toggleMute);
  els.btnReset.addEventListener('click', () => resetGame(state.mode));
  els.btnPlayAgain.addEventListener('click', () => resetGame(state.mode));
  els.btnInspectBody.addEventListener('click', () => {
    els.endModal.classList.add('hidden');
    if (!xrayEnabled) toggleXray();
  });

  els.btnSources.addEventListener('click', () => {
    els.sourcesModal.classList.remove('hidden');
  });
  els.btnCloseSources.addEventListener('click', () => {
    els.sourcesModal.classList.add('hidden');
  });
  els.sourcesModal.addEventListener('click', (e) => {
    if (e.target === els.sourcesModal) els.sourcesModal.classList.add('hidden');
  });
  els.endModal.addEventListener('click', (e) => {
    if (e.target === els.endModal) els.endModal.classList.add('hidden');
  });

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 'escape') {
      els.sourcesModal.classList.add('hidden');
      els.endModal.classList.add('hidden');
      return;
    }
    if (isAnyModalOpen()) return;
    if (key === 'x') {
      toggleXray();
      return;
    }
    if (key === 'm') {
      toggleMute();
      return;
    }
    const matched = Object.values(ACTIONS).find((a) => a.hotkey.toLowerCase() === key);
    if (matched) {
      handleAction(matched.id);
    }
  });

  window.addEventListener('resize', () => particles.resize());

  // Android Chrome PWA install prompt + Service Worker registration
  let deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (els.btnInstall) els.btnInstall.classList.remove('hidden');
  });

  if (els.btnInstall) {
    els.btnInstall.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try {
        await deferredInstallPrompt.userChoice;
      } catch {
        // Ignore dismissed prompt errors
      }
      deferredInstallPrompt = null;
      els.btnInstall.classList.add('hidden');
    });
  }

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    if (els.btnInstall) els.btnInstall.classList.add('hidden');
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

// Animation & Survival Tick Loop
let lastTime = performance.now();
let survivalAccumulator = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  particles.step(dt);

  if (state.mode === 'survival' && state.status === 'alive' && !isAnyModalOpen()) {
    survivalAccumulator += dt;
    if (survivalAccumulator >= 0.2) {
      state = tickSurvival(state, survivalAccumulator);
      survivalAccumulator = 0;
      renderAll();
    }
  } else {
    survivalAccumulator = 0;
  }

  requestAnimationFrame(frame);
}

buildStaticUI();
bindEvents();
particles.resize();
renderAll();
requestAnimationFrame(frame);
