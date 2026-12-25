const PROP_SVGS = {
  cigarette: `
    <g transform="translate(210, 128) rotate(-18)">
      <rect x="0" y="0" width="34" height="6" rx="2" fill="#f8fafc" />
      <rect x="0" y="0" width="10" height="6" rx="2" fill="#d97706" />
      <rect x="31" y="0" width="5" height="6" rx="1" fill="#f97316" />
      <circle cx="35" cy="3" r="4" fill="#ef4444" opacity="0.7" />
    </g>`,
  vape: `
    <g transform="translate(210, 125) rotate(-20)">
      <rect x="0" y="0" width="28" height="10" rx="4" fill="#334155" stroke="#38bdf8" stroke-width="1.2" />
      <rect x="26" y="2" width="7" height="6" rx="2" fill="#0ea5e9" />
      <circle cx="10" cy="5" r="2" fill="#38bdf8" />
    </g>`,
  beer: `
    <g transform="translate(206, 114)">
      <rect x="0" y="6" width="24" height="30" rx="4" fill="#f59e0b" stroke="#fde68a" stroke-width="1.5" />
      <path d="M24 12 C32 12 32 28 24 28" fill="none" stroke="#fde68a" stroke-width="3" />
      <path d="M-1 8 Q4 0 10 6 Q16 0 25 8 Z" fill="#fffbeb" />
    </g>`,
  liquor: `
    <g transform="translate(210, 122)">
      <polygon points="2,0 20,0 17,22 5,22" fill="#b45309" stroke="#e2e8f0" stroke-width="1.5" />
      <polygon points="3.5,8 18.5,8 16.5,20 5.5,20" fill="#ea580c" opacity="0.85" />
    </g>`,
  fast_food: `
    <g transform="translate(204, 120)">
      <path d="M0 12 C2 0 30 0 32 12 Z" fill="#d97706" />
      <rect x="-1" y="12" width="34" height="4" rx="2" fill="#22c55e" />
      <rect x="0" y="16" width="32" height="5" rx="2" fill="#7c2d12" />
      <rect x="1" y="21" width="30" height="6" rx="3" fill="#b45309" />
    </g>`,
  soda: `
    <g transform="translate(210, 116)">
      <rect x="2" y="4" width="18" height="28" rx="4" fill="#e11d48" stroke="#fda4af" stroke-width="1.2" />
      <path d="M11 4 L15 -6" stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round" />
      <path d="M7 15 L15 15 L9 23 L14 23" fill="none" stroke="#fde047" stroke-width="2" />
    </g>`,
  sedentary: `
    <g transform="translate(202, 118)">
      <rect x="0" y="0" width="28" height="20" rx="3" fill="#1e293b" stroke="#38bdf8" stroke-width="1.6" />
      <rect x="3" y="3" width="22" height="14" rx="1" fill="#0ea5e9" opacity="0.45" />
    </g>`,
  all_nighter: `
    <g transform="translate(208, 108)">
      <path d="M18 4 A12 12 0 1 0 28 22 A9 9 0 1 1 18 4 Z" fill="#c084fc" />
    </g>`,
  water: `
    <g transform="translate(210, 115)">
      <rect x="4" y="6" width="16" height="28" rx="5" fill="#0284c7" stroke="#bae6fd" stroke-width="1.5" />
      <rect x="8" y="1" width="8" height="5" rx="1.5" fill="#e0f2fe" />
      <path d="M7 18 Q12 14 17 18" fill="none" stroke="#bae6fd" stroke-width="1.5" />
    </g>`,
  exercise: `
    <g transform="translate(205, 120)">
      <rect x="0" y="7" width="30" height="4" rx="2" fill="#94a3b8" />
      <rect x="2" y="2" width="6" height="14" rx="2" fill="#34d399" />
      <rect x="22" y="2" width="6" height="14" rx="2" fill="#34d399" />
    </g>`,
  healthy_meal: `
    <g transform="translate(204, 122)">
      <path d="M0 10 Q16 26 32 10 Z" fill="#f8fafc" />
      <circle cx="9" cy="8" r="5" fill="#22c55e" />
      <circle cx="17" cy="6" r="5" fill="#16a34a" />
      <circle cx="24" cy="9" r="4.5" fill="#f97316" />
    </g>`,
  sleep: `
    <g transform="translate(206, 114)">
      <rect x="0" y="6" width="28" height="16" rx="7" fill="#e0e7ff" stroke="#818cf8" stroke-width="1.5" />
    </g>`,
};

const MOUTH_PATHS = {
  0: 'M144 128 Q160 140 176 128', // confident smile
  1: 'M146 131 Q160 133 174 131', // strained flat
  2: 'M145 135 Q160 127 175 135', // grimace frown
  3: 'M146 137 Q160 124 174 137', // distressed gasp
  4: 'M149 131 Q160 143 171 131 Q160 123 149 131 Z', // collapsed open mouth
};

export function renderAvatar(container) {
  container.innerHTML = `
    <svg id="avatar-svg" class="avatar-svg" viewBox="0 0 320 440" role="img" aria-label="Animated Health Avatar">
      <defs>
        <radialGradient id="stage-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="xray-aura" cx="50%" cy="46%" r="48%">
          <stop offset="0%" stop-color="#06b6d4" stop-opacity="0.32" />
          <stop offset="100%" stop-color="#083344" stop-opacity="0" />
        </radialGradient>
        <filter id="organ-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <!-- Floor shadow -->
      <ellipse id="avatar-shadow" cx="160" cy="406" rx="68" ry="14" fill="#020617" opacity="0.65" />
      <ellipse cx="160" cy="220" rx="135" ry="180" fill="url(#stage-glow)" class="normal-glow" />
      <ellipse cx="160" cy="220" rx="138" ry="185" fill="url(#xray-aura)" class="xray-glow" />

      <!-- Main Character Rig -->
      <g id="avatar-rig" class="avatar-rig">
        <!-- Legs -->
        <g id="legs">
          <path d="M132 292 L124 388 Q124 398 112 398 L104 398 Q98 398 100 390 L108 386 L114 292 Z" fill="#1e293b" stroke="#334155" stroke-width="2" />
          <path d="M188 292 L196 388 Q196 398 208 398 L216 398 Q222 398 220 390 L212 386 L206 292 Z" fill="#1e293b" stroke="#334155" stroke-width="2" />
          <!-- Shoes -->
          <rect x="94" y="388" width="36" height="12" rx="6" fill="#0f172a" stroke="#475569" stroke-width="1.5" />
          <rect x="190" y="388" width="36" height="12" rx="6" fill="#0f172a" stroke="#475569" stroke-width="1.5" />
        </g>

        <!-- Upper Body (tilts with posture slouch) -->
        <g id="upper-body" class="upper-body">
          <!-- Left Arm -->
          <g id="arm-left">
            <path d="M114 176 Q84 218 96 276" fill="none" stroke="#334155" stroke-width="24" stroke-linecap="round" />
            <circle cx="96" cy="280" r="12" class="skin-fill" fill="#f4c29f" />
          </g>

          <!-- Right Arm -->
          <g id="arm-right" class="arm-right">
            <path d="M206 176 Q236 218 224 276" fill="none" stroke="#334155" stroke-width="24" stroke-linecap="round" />
            <circle cx="224" cy="280" r="12" class="skin-fill" fill="#f4c29f" />
          </g>

          <!-- Torso (breathes) -->
          <g id="torso" class="torso-breath">
            <rect x="110" y="162" width="100" height="136" rx="34" class="shirt-fill" fill="#2563eb" stroke="#60a5fa" stroke-width="2" />
            <!-- Collar / Neck -->
            <rect x="146" y="142" width="28" height="28" rx="10" class="skin-fill" fill="#f4c29f" />
            <path d="M138 164 Q160 182 182 164" fill="none" stroke="#93c5fd" stroke-width="2.5" opacity="0.6" />
          </g>

          <!-- Head -->
          <g id="head-group" class="head-group">
            <!-- Ears -->
            <circle cx="114" cy="106" r="10" class="skin-fill" fill="#f4c29f" />
            <circle cx="206" cy="106" r="10" class="skin-fill" fill="#f4c29f" />
            <!-- Face Shape -->
            <rect x="116" y="54" width="88" height="96" rx="42" class="skin-fill" fill="#f4c29f" stroke="#1e293b" stroke-width="2" />

            <!-- Hair -->
            <g id="hair-group">
              <path d="M114 96 C112 52 140 36 164 38 C194 40 208 58 206 96 C198 76 184 68 160 68 C136 68 122 76 114 96 Z" fill="#1e1b4b" />
              <path d="M140 42 Q158 28 176 42" fill="none" stroke="#312e81" stroke-width="5" stroke-linecap="round" />
            </g>

            <!-- Under-eye dark circles -->
            <ellipse id="eyebag-left" cx="141" cy="112" rx="11" ry="4.5" fill="#4c1d95" opacity="0" />
            <ellipse id="eyebag-right" cx="179" cy="112" rx="11" ry="4.5" fill="#4c1d95" opacity="0" />

            <!-- Live Eyes -->
            <g id="eyes-alive" class="eyes-blink">
              <ellipse cx="141" cy="103" rx="8.5" ry="9" fill="#ffffff" />
              <ellipse cx="179" cy="103" rx="8.5" ry="9" fill="#ffffff" />
              <!-- Bloodshot tint -->
              <ellipse id="eye-red-left" cx="141" cy="103" rx="8.5" ry="9" fill="#ef4444" opacity="0" />
              <ellipse id="eye-red-right" cx="179" cy="103" rx="8.5" ry="9" fill="#ef4444" opacity="0" />
              <circle cx="142" cy="104" r="4.3" fill="#0f172a" />
              <circle cx="180" cy="104" r="4.3" fill="#0f172a" />
              <circle cx="144" cy="102" r="1.5" fill="#ffffff" />
              <circle cx="182" cy="102" r="1.5" fill="#ffffff" />
            </g>

            <!-- Collapsed X Eyes -->
            <g id="eyes-dead" opacity="0" stroke="#0f172a" stroke-width="3" stroke-linecap="round">
              <line x1="135" y1="97" x2="147" y2="109" />
              <line x1="147" y1="97" x2="135" y2="109" />
              <line x1="173" y1="97" x2="185" y2="109" />
              <line x1="185" y1="97" x2="173" y2="109" />
            </g>

            <!-- Eyebrows -->
            <path id="brow-left" d="M131 90 Q141 86 150 90" fill="none" stroke="#1e1b4b" stroke-width="3" stroke-linecap="round" />
            <path id="brow-right" d="M170 90 Q179 86 189 90" fill="none" stroke="#1e1b4b" stroke-width="3" stroke-linecap="round" />

            <!-- Nose -->
            <path d="M160 107 L157 117 L163 117" fill="none" stroke="#9a6c50" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.65" />

            <!-- Mouth -->
            <path id="avatar-mouth" d="${MOUTH_PATHS[0]}" fill="none" stroke="#451a03" stroke-width="3.2" stroke-linecap="round" />

            <!-- Sweat drop (visible in degraded/critical stages) -->
            <path id="sweat-drop" d="M196 76 Q202 86 196 90 Q190 86 196 76 Z" fill="#38bdf8" opacity="0" />
          </g>

          <!-- X-RAY ORGAN OVERLAY -->
          <g id="xray-layer" class="xray-layer" aria-hidden="true">
            <!-- Skull & Ribcage Silhouette -->
            <rect x="116" y="54" width="88" height="96" rx="42" fill="#082f49" fill-opacity="0.72" stroke="#22d3ee" stroke-width="1.8" />
            <rect x="110" y="162" width="100" height="136" rx="34" fill="#082f49" fill-opacity="0.82" stroke="#22d3ee" stroke-width="1.8" />
            <g stroke="#22d3ee" stroke-width="1.6" stroke-opacity="0.32" fill="none">
              <line x1="160" y1="168" x2="160" y2="270" />
              <path d="M126 184 Q160 176 194 184" />
              <path d="M123 200 Q160 192 197 200" />
              <path d="M124 216 Q160 208 196 216" />
              <path d="M128 232 Q160 225 192 232" />
            </g>

            <!-- BRAIN -->
            <g id="organ-brain" class="organ-brain" filter="url(#organ-glow)">
              <path id="brain-shape" d="M134 86 C128 72 140 60 156 64 C160 58 176 60 184 70 C192 78 188 94 176 96 C168 98 162 94 160 92 C156 96 140 98 134 86 Z" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.2" />
              <path id="brain-sparks" d="M142 78 Q152 72 160 80 Q168 72 178 80" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="4 4" />
            </g>

            <!-- LUNGS -->
            <g id="organ-lungs" class="organ-lungs" filter="url(#organ-glow)">
              <path id="lung-left" d="M154 178 C134 178 122 198 122 224 C122 238 136 242 152 236 Z" fill="#ff7b9c" stroke="#fce7f3" stroke-width="1.2" />
              <path id="lung-right" d="M166 178 C186 178 198 198 198 224 C198 238 184 242 168 236 Z" fill="#ff7b9c" stroke="#fce7f3" stroke-width="1.2" />
              <g id="lung-tar-spots" opacity="0" fill="#09090b">
                <circle cx="134" cy="208" r="4" />
                <circle cx="142" cy="222" r="5" />
                <circle cx="182" cy="205" r="4.5" />
                <circle cx="176" cy="224" r="5.5" />
                <circle cx="132" cy="226" r="3" />
              </g>
            </g>

            <!-- HEART -->
            <g id="organ-heart" class="organ-heart" filter="url(#organ-glow)">
              <path id="heart-shape" d="M162 206 C158 196 146 198 148 209 C149 218 162 227 162 227 C162 227 175 218 176 209 C178 198 166 196 162 206 Z" fill="#ef4444" stroke="#fee2e2" stroke-width="1.2" />
            </g>

            <!-- LIVER -->
            <g id="organ-liver" class="organ-liver" filter="url(#organ-glow)">
              <path id="liver-shape" d="M126 248 Q152 242 174 252 Q166 270 132 272 Q122 264 126 248 Z" fill="#a84438" stroke="#fde68a" stroke-width="1.1" />
              <g id="liver-scars" opacity="0" stroke="#3f2e1d" stroke-width="2" stroke-linecap="round">
                <line x1="135" y1="254" x2="146" y2="265" />
                <line x1="151" y1="252" x2="160" y2="263" />
                <circle cx="143" cy="260" r="2.2" fill="#3f2e1d" />
              </g>
            </g>

            <!-- Organ callout tags in X-ray -->
            <g font-family="ui-monospace, monospace" font-size="8.5" fill="#67e8f9" opacity="0.92">
              <line x1="188" y1="78" x2="234" y2="78" stroke="#22d3ee" stroke-width="0.9" stroke-opacity="0.55" />
              <text x="238" y="81">BRAIN</text>
              <line x1="196" y1="196" x2="234" y2="196" stroke="#22d3ee" stroke-width="0.9" stroke-opacity="0.55" />
              <text x="238" y="199">LUNGS</text>
              <line x1="176" y1="216" x2="234" y2="216" stroke="#22d3ee" stroke-width="0.9" stroke-opacity="0.55" />
              <text x="238" y="219">HEART</text>
              <line x1="174" y1="260" x2="234" y2="260" stroke="#22d3ee" stroke-width="0.9" stroke-opacity="0.55" />
              <text x="238" y="263">LIVER</text>
            </g>
          </g>

          <!-- Action Prop Slot -->
          <g id="action-prop" class="action-prop"></g>
        </g>
      </g>
    </svg>
  `;

  const svg = container.querySelector('#avatar-svg');
  return {
    svg,
    rig: svg.querySelector('#avatar-rig'),
    upperBody: svg.querySelector('#upper-body'),
    skinNodes: Array.from(svg.querySelectorAll('.skin-fill')),
    hairGroup: svg.querySelector('#hair-group'),
    eyebagLeft: svg.querySelector('#eyebag-left'),
    eyebagRight: svg.querySelector('#eyebag-right'),
    eyeRedLeft: svg.querySelector('#eye-red-left'),
    eyeRedRight: svg.querySelector('#eye-red-right'),
    eyesAlive: svg.querySelector('#eyes-alive'),
    eyesDead: svg.querySelector('#eyes-dead'),
    mouth: svg.querySelector('#avatar-mouth'),
    sweatDrop: svg.querySelector('#sweat-drop'),
    brainShape: svg.querySelector('#brain-shape'),
    brainSparks: svg.querySelector('#brain-sparks'),
    lungLeft: svg.querySelector('#lung-left'),
    lungRight: svg.querySelector('#lung-right'),
    lungTarSpots: svg.querySelector('#lung-tar-spots'),
    heartShape: svg.querySelector('#heart-shape'),
    liverShape: svg.querySelector('#liver-shape'),
    liverScars: svg.querySelector('#liver-scars'),
    propSlot: svg.querySelector('#action-prop'),
    poseTimer: null,
  };
}

export function updateAvatarVisuals(handle, visual, state) {
  if (!handle || !handle.svg) return;

  handle.svg.dataset.stage = String(visual.stage);
  handle.svg.dataset.collapsed = visual.collapsed ? 'true' : 'false';

  const breathSec = visual.breathRateSec > 0 ? `${visual.breathRateSec}s` : '0s';
  const heartSec = visual.heartBpm > 0 ? `${(60 / visual.heartBpm).toFixed(2)}s` : '0s';
  handle.svg.style.setProperty('--breath-duration', breathSec);
  handle.svg.style.setProperty('--heart-duration', heartSec);
  handle.svg.style.setProperty('--posture-deg', `${visual.postureDeg}deg`);

  for (const node of handle.skinNodes) {
    node.setAttribute('fill', visual.skinColor);
  }
  handle.hairGroup.setAttribute('opacity', String(visual.hairOpacity));
  handle.eyebagLeft.setAttribute('opacity', String(visual.eyeBagOpacity));
  handle.eyebagRight.setAttribute('opacity', String(visual.eyeBagOpacity));
  handle.eyeRedLeft.setAttribute('opacity', String(visual.eyeRedness));
  handle.eyeRedRight.setAttribute('opacity', String(visual.eyeRedness));

  handle.eyesAlive.setAttribute('opacity', visual.collapsed ? '0' : '1');
  handle.eyesDead.setAttribute('opacity', visual.collapsed ? '1' : '0');
  handle.mouth.setAttribute('d', MOUTH_PATHS[visual.stage] || MOUTH_PATHS[0]);
  handle.mouth.setAttribute('fill', visual.stage === 4 ? '#1e293b' : 'none');
  handle.sweatDrop.setAttribute('opacity', visual.stage === 2 || visual.stage === 3 ? '0.9' : '0');

  // Organ visuals
  handle.brainShape.setAttribute('fill', visual.brainColor);
  handle.brainSparks.setAttribute('opacity', String(visual.brainGlow));

  handle.lungLeft.setAttribute('fill', visual.lungColor);
  handle.lungRight.setAttribute('fill', visual.lungColor);
  handle.lungTarSpots.setAttribute('opacity', String(visual.tarOpacity));

  handle.heartShape.setAttribute('fill', visual.heartColor);

  handle.liverShape.setAttribute('fill', visual.liverColor);
  handle.liverScars.setAttribute('opacity', String(visual.liverScarOpacity));

  // Subtle organ swelling on severe liver damage
  const liverScale = 1 + (1 - state.organs.liver / 100) * 0.14;
  handle.liverShape.setAttribute(
    'transform',
    `translate(150 258) scale(${liverScale.toFixed(3)}) translate(-150 -258)`,
  );
}

export function setXrayMode(handle, enabled) {
  if (!handle || !handle.svg) return;
  handle.svg.dataset.xray = enabled ? 'true' : 'false';
}

const POSE_CLASSES = ['pose-cough', 'pose-wobble', 'pose-jitter', 'pose-slump', 'pose-heal'];

export function clearActionPose(handle) {
  if (!handle || !handle.svg) return;
  if (handle.poseTimer) {
    clearTimeout(handle.poseTimer);
    handle.poseTimer = null;
  }
  handle.rig.classList.remove(...POSE_CLASSES);
  handle.propSlot.innerHTML = '';
}

export function triggerActionPose(handle, actionId, pose = 'cough') {
  if (!handle || !handle.svg) return;
  clearActionPose(handle);

  // Force reflow so repeated clicks re-trigger the keyframe cleanly
  void handle.rig.getBoundingClientRect();

  const cls = `pose-${pose}`;
  handle.rig.classList.add(cls);
  handle.propSlot.innerHTML = PROP_SVGS[actionId] || '';

  handle.poseTimer = setTimeout(() => {
    clearActionPose(handle);
  }, 900);
}
