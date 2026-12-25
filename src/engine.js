import { ACTIONS, ORGANS } from './data.js';

export const BASELINE_AGE_YEARS = 25;
export const BASELINE_LIFESPAN_YEARS = 80;
export const MAX_LIFESPAN_YEARS = 95;
export const MINUTES_PER_YEAR = 365 * 24 * 60; // 525,600
const MAX_LOG_ENTRIES = 40;
const MAX_SCAR_PER_ORGAN = 85;

function clamp(val, min, max) {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function round1(val) {
  return Math.round(val * 10) / 10;
}

function lerp(a, b, t) {
  const c = clamp(t, 0, 1);
  return a + (b - a) * c;
}

function lerpHex(hexA, hexB, t) {
  const c = clamp(t, 0, 1);
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, c));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, c));
  const bl = Math.round(lerp(a & 255, b & 255, c));
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

function computeVitality(organs) {
  const values = ORGANS.map((o) => organs[o]);
  const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
  const minVal = Math.min(...values);
  return round1(clamp(avg * 0.65 + minVal * 0.35, 0, 100));
}

function detectCollapse(organs, vitality, lifeExpectancyMinutes, currentAgeYears) {
  const failedOrgan = ORGANS.find((o) => organs[o] <= 0);
  if (failedOrgan) {
    const names = {
      lungs: 'Acute Respiratory Failure',
      liver: 'Catastrophic Liver Failure',
      heart: 'Cardiac Arrest',
      brain: 'Severe Neurological Collapse',
    };
    return names[failedOrgan];
  }
  if (vitality <= 0) {
    return 'Multi-Organ Systemic Collapse';
  }
  if (lifeExpectancyMinutes < currentAgeYears * MINUTES_PER_YEAR) {
    return 'Life Expectancy Exhausted';
  }
  return null;
}

export function createInitialState(mode = 'sandbox') {
  const safeMode = mode === 'survival' ? 'survival' : 'sandbox';
  return {
    mode: safeMode,
    status: 'alive', // 'alive' | 'collapsed' | 'survived'
    currentAgeYears: BASELINE_AGE_YEARS,
    targetAgeYears: BASELINE_LIFESPAN_YEARS,
    lifeExpectancyMinutes: BASELINE_LIFESPAN_YEARS * MINUTES_PER_YEAR,
    minutesLost: 0,
    minutesGained: 0,
    organs: { lungs: 100, liver: 100, heart: 100, brain: 100 },
    scars: { lungs: 0, liver: 0, heart: 0, brain: 0 },
    vitality: 100,
    stress: 20,
    counts: {},
    log: [],
    collapseCause: null,
  };
}

export function applyAction(state, actionId, multiplier = 1) {
  if (!state || state.status !== 'alive') {
    return { state, event: null };
  }
  const action = ACTIONS[actionId];
  if (!action) {
    return { state, event: null };
  }
  if (action.category === 'recovery' && state.mode !== 'survival') {
    return { state, event: null };
  }

  // Recovery actions always execute at 1x to prevent instant full-heal exploits in Survival
  const safeMult =
    action.category === 'recovery'
      ? 1
      : clamp(Math.floor(Number(multiplier) || 1), 1, 365);

  const nextOrgans = { ...state.organs };
  const nextScars = { ...state.scars };

  for (const organ of ORGANS) {
    const rawDelta = action.organDelta[organ] * safeMult;
    if (rawDelta < 0) {
      const damage = Math.abs(rawDelta);
      nextScars[organ] = round1(
        clamp(nextScars[organ] + damage * action.scarRate, 0, MAX_SCAR_PER_ORGAN),
      );
      nextOrgans[organ] = round1(clamp(nextOrgans[organ] - damage, 0, 100));
    } else if (rawDelta > 0) {
      const ceiling = clamp(100 - nextScars[organ], 0, 100);
      nextOrgans[organ] = round1(clamp(nextOrgans[organ] + rawDelta, 0, ceiling));
    }
  }

  const totalMinutesDelta = action.minutesDelta * safeMult;
  const nextLifeExpectancyMinutes = clamp(
    state.lifeExpectancyMinutes + totalMinutesDelta,
    0,
    MAX_LIFESPAN_YEARS * MINUTES_PER_YEAR,
  );
  const nextMinutesLost =
    totalMinutesDelta < 0 ? state.minutesLost + Math.abs(totalMinutesDelta) : state.minutesLost;
  const nextMinutesGained =
    totalMinutesDelta > 0 ? state.minutesGained + totalMinutesDelta : state.minutesGained;

  const nextVitality = computeVitality(nextOrgans);
  const nextStress = round1(clamp(state.stress + action.stressDelta * Math.min(safeMult, 3), 0, 100));
  const collapseCause = detectCollapse(
    nextOrgans,
    nextVitality,
    nextLifeExpectancyMinutes,
    state.currentAgeYears,
  );
  const nextStatus = collapseCause ? 'collapsed' : 'alive';

  const nextCounts = {
    ...state.counts,
    [actionId]: (state.counts[actionId] || 0) + safeMult,
  };

  const event = {
    actionId,
    name: action.name,
    icon: action.icon,
    category: action.category,
    multiplier: safeMult,
    minutesDelta: totalMinutesDelta,
    primaryOrgans: action.primaryOrgans,
    effect: action.effect,
    pose: action.pose,
    collapsed: nextStatus === 'collapsed',
  };

  const logEntry = {
    id: `${Date.now()}-${state.log.length}`,
    icon: action.icon,
    label: safeMult > 1 ? `${safeMult}× ${action.name}` : action.name,
    minutesDelta: totalMinutesDelta,
    category: action.category,
    primaryOrgans: action.primaryOrgans,
  };

  const nextState = {
    ...state,
    status: nextStatus,
    lifeExpectancyMinutes: nextLifeExpectancyMinutes,
    minutesLost: nextMinutesLost,
    minutesGained: nextMinutesGained,
    organs: nextOrgans,
    scars: nextScars,
    vitality: nextVitality,
    stress: nextStress,
    counts: nextCounts,
    log: [logEntry, ...state.log].slice(0, MAX_LOG_ENTRIES),
    collapseCause,
  };

  return { state: nextState, event };
}

export function tickSurvival(state, dtSeconds) {
  if (!state || state.mode !== 'survival' || state.status !== 'alive') {
    return state;
  }
  const dt = Number(dtSeconds);
  if (!Number.isFinite(dt) || dt <= 0) {
    return state;
  }

  const cappedDt = Math.min(dt, 5);
  const nextAge = Math.min(state.targetAgeYears, state.currentAgeYears + cappedDt * 0.45);
  const nextStress = round1(clamp(state.stress + cappedDt * 3.8, 0, 100));
  const nextOrgans = { ...state.organs };

  if (nextStress >= 95) {
    nextOrgans.heart = round1(clamp(nextOrgans.heart - cappedDt * 1.4, 0, 100));
    nextOrgans.brain = round1(clamp(nextOrgans.brain - cappedDt * 1.2, 0, 100));
  }

  const nextVitality = computeVitality(nextOrgans);
  const collapseCause = detectCollapse(
    nextOrgans,
    nextVitality,
    state.lifeExpectancyMinutes,
    nextAge,
  );

  if (collapseCause) {
    return {
      ...state,
      status: 'collapsed',
      currentAgeYears: round1(Math.min(nextAge, state.targetAgeYears)),
      stress: nextStress,
      organs: nextOrgans,
      vitality: nextVitality,
      collapseCause,
    };
  }

  if (nextAge >= state.targetAgeYears) {
    return {
      ...state,
      status: 'survived',
      currentAgeYears: state.targetAgeYears,
      stress: nextStress,
      organs: nextOrgans,
      vitality: nextVitality,
    };
  }

  return {
    ...state,
    currentAgeYears: round1(nextAge),
    stress: nextStress,
    organs: nextOrgans,
    vitality: nextVitality,
  };
}

export function getAvatarStage(state) {
  const collapsed = state.status === 'collapsed';
  const v = clamp(state.vitality, 0, 100);
  const damageRatio = 1 - v / 100;

  let stage = 0;
  let label = 'Thriving';
  if (collapsed) {
    stage = 4;
    label = 'Collapsed';
  } else if (v >= 80) {
    stage = 0;
    label = 'Thriving';
  } else if (v >= 55) {
    stage = 1;
    label = 'Strained';
  } else if (v >= 30) {
    stage = 2;
    label = 'Degraded';
  } else {
    stage = 3;
    label = 'Critical';
  }

  const lungDmg = 1 - state.organs.lungs / 100;
  const liverDmg = 1 - state.organs.liver / 100;
  const heartDmg = 1 - state.organs.heart / 100;
  const brainDmg = 1 - state.organs.brain / 100;

  // Skin shifts from healthy warm peach -> tired pale -> sallow jaundiced (more yellow if liver damaged)
  const baseSkin = lerpHex('#f4c29f', '#c7bfa7', damageRatio);
  const skinColor = lerpHex(baseSkin, '#d2c276', liverDmg * 0.55);

  // Lungs: healthy rose -> smoky grey -> tar black
  const lungMid = lerpHex('#ff7b9c', '#7a7578', Math.min(1, lungDmg * 1.5));
  const lungColor = lungDmg > 0.5 ? lerpHex(lungMid, '#292629', (lungDmg - 0.5) * 2) : lungMid;

  // Liver: healthy terracotta -> fatty ochre -> scarred dark olive
  const liverMid = lerpHex('#a84438', '#cfa940', Math.min(1, liverDmg * 1.5));
  const liverColor = liverDmg > 0.5 ? lerpHex(liverMid, '#695838', (liverDmg - 0.5) * 2) : liverMid;

  // Heart: vibrant red -> stressed crimson/purple
  const heartColor = lerpHex('#ef4444', '#7f1d3a', heartDmg);

  // Brain: luminous sky blue -> foggy slate
  const brainColor = lerpHex('#38bdf8', '#525b6b', brainDmg);

  return {
    stage,
    label,
    collapsed,
    skinColor,
    postureDeg: round1(collapsed ? 26 : lerp(0, 14, damageRatio)),
    eyeBagOpacity: round1(clamp(lerp(0, 0.95, Math.max(damageRatio, brainDmg * 0.9)), 0, 1)),
    eyeRedness: round1(clamp((1 - Math.min(state.organs.liver, state.organs.brain) / 100) * 0.85, 0, 0.85)),
    hairOpacity: round1(clamp(lerp(1, 0.42, damageRatio), 0.35, 1)),
    breathRateSec: round1(collapsed ? 0 : lerp(3.4, 1.35, Math.max(lungDmg, heartDmg * 0.7))),
    heartBpm: collapsed ? 0 : Math.round(lerp(68, 148, Math.max(heartDmg, state.stress / 140))),
    lungColor,
    liverColor,
    heartColor,
    brainColor,
    brainGlow: round1(clamp(1 - brainDmg, 0.1, 1)),
    tarOpacity: round1(clamp((lungDmg - 0.15) * 1.1, 0, 0.95)),
    liverScarOpacity: round1(clamp((liverDmg - 0.2) * 1.1, 0, 0.9)),
  };
}

export function formatLifeExpectancy(totalMinutes) {
  const safe = Math.max(0, Math.round(Number(totalMinutes) || 0));
  const years = Math.floor(safe / MINUTES_PER_YEAR);
  const remAfterYears = safe % MINUTES_PER_YEAR;
  const days = Math.floor(remAfterYears / 1440);
  const remAfterDays = remAfterYears % 1440;
  const hours = Math.floor(remAfterDays / 60);
  const mins = remAfterDays % 60;
  return `${years}y ${days}d ${hours}h ${mins}m`;
}

export function formatMinutesDelta(minutes) {
  const num = Math.round(Number(minutes) || 0);
  const sign = num >= 0 ? '+' : '-';
  const abs = Math.abs(num);

  if (abs < 60) {
    return `${sign}${abs}m`;
  }
  if (abs < 1440) {
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return m > 0 ? `${sign}${h}h ${m}m` : `${sign}${h}h`;
  }
  if (abs < MINUTES_PER_YEAR) {
    const d = Math.floor(abs / 1440);
    const h = Math.floor((abs % 1440) / 60);
    return h > 0 ? `${sign}${d}d ${h}h` : `${sign}${d}d`;
  }
  const y = Math.floor(abs / MINUTES_PER_YEAR);
  const d = Math.floor((abs % MINUTES_PER_YEAR) / 1440);
  return d > 0 ? `${sign}${y}y ${d}d` : `${sign}${y}y`;
}
