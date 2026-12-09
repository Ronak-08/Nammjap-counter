import { browser } from '$app/environment';
import { tick } from 'svelte';
import { MILESTONES, getUpgradeCost } from './shopCatalog.js';

const DEFAULT_DATA = {
  count: 0,
  nam: '',
  dailyCount: 0,
  dailyGoal: 1000,
  setColor: 'text-on-surface',
  coins: 0,
  totalCoinsEarned: 0,
  level: 1,
  unlockedColors: ['text-on-surface'],
  unlockedRings: ['default'],
  setRing: 'default',
  unlockedEffects: ['classic'],
  setEffect: 'classic',
  exp: 0,
  streak: 0,
  longestStreak: 0,
  lastActiveDay: null,
  lastGoalRewardDay: null,
  claimedMilestones: [],
  useTapMultiplier: true,
  haptics: true,
  upgrades: {
    coinBoost: 0,
    xpBoost: 0,
    malaBonus: 0,
    autoEfficiency: 0,
    tapPower: 0
  },
  boosters: {
    doubleCoinsUntil: 0,
    doubleXpUntil: 0,
    autoAuraUntil: 0
  },
  auto: {
    running: false,
    intervalSec: 1,
    lastTickAt: null,
    remainderMs: 0,
    sessionCount: 0,
    startedAt: null
  }
};

export const data = $state(structuredClone(DEFAULT_DATA));

export const runtime = $state({
  tickProgress: 0,
  remainingSec: 0,
  now: Date.now(),
  wakeLockActive: false,
  wakeLockSupported: false,
  initialized: false
});

export const toastState = $state({
  show: false,
  content: ''
});

let saveDebounceTimer = null;
let lastSaveAt = 0;
let worker = null;
let fallbackTimer = null;
let rafId = null;
let clockTimer = null;
let wakeLockSentinel = null;

export async function triggerToast(msg) {
  if (!browser) return;
  if (toastState.show) {
    toastState.show = false;
    await tick();
  }
  toastState.content = msg;
  toastState.show = true;
}

export function getRequiredXp(level = data.level) {
  return 10 * Math.max(1, level) ** 2;
}

export function getAutoIntervalMs() {
  const sec = Number(data.auto.intervalSec);
  const clamped = Number.isFinite(sec) ? Math.min(60, Math.max(0.1, sec)) : 1;
  return Math.round(clamped * 1000);
}

export function getEffectiveTapPower() {
  const bonus = data.upgrades?.tapPower || 0;
  return data.useTapMultiplier ? 1 + bonus : 1;
}

export function getCoinMultiplier(source = 'manual', now = Date.now()) {
  const upgradeMult = 1 + (data.upgrades?.coinBoost || 0) * 0.2;
  const streakMult = 1 + Math.min(data.streak || 0, 10) * 0.05;
  const boosterMult = (data.boosters?.doubleCoinsUntil || 0) > now ? 2 : 1;
  let sourceMult = 1;
  if (source === 'auto') {
    const autoBase = 0.5 + (data.upgrades?.autoEfficiency || 0) * 0.2;
    const auraBonus = (data.boosters?.autoAuraUntil || 0) > now ? 0.5 : 0;
    sourceMult = autoBase + auraBonus;
  }
  return upgradeMult * streakMult * boosterMult * sourceMult;
}

export function getXpMultiplier(source = 'manual', now = Date.now()) {
  const upgradeMult = 1 + (data.upgrades?.xpBoost || 0) * 0.25;
  const boosterMult = (data.boosters?.doubleXpUntil || 0) > now ? 2 : 1;
  let sourceMult = 1;
  if (source === 'auto') {
    const autoBase = 0.5 + (data.upgrades?.autoEfficiency || 0) * 0.2;
    const auraBonus = (data.boosters?.autoAuraUntil || 0) > now ? 0.5 : 0;
    sourceMult = autoBase + auraBonus;
  }
  return upgradeMult * boosterMult * sourceMult;
}

export function getMalaCoinReward(source = 'manual', now = Date.now()) {
  const base = 5 + (data.upgrades?.malaBonus || 0) * 3;
  return Math.max(1, Math.round(base * getCoinMultiplier(source, now)));
}

export function getLevelCoinReward(level, source = 'manual', now = Date.now()) {
  let base = 3;
  if (level > 50) base = 25;
  else if (level > 25) base = 12;
  else if (level > 10) base = 6;
  return Math.max(1, Math.round(base * getCoinMultiplier(source, now)));
}

export function restore() {
  if (!browser) return;
  const raw = localStorage.getItem('data');
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      Object.assign(data, structuredClone(DEFAULT_DATA), parsed, {
        upgrades: { ...DEFAULT_DATA.upgrades, ...(parsed.upgrades || {}) },
        boosters: { ...DEFAULT_DATA.boosters, ...(parsed.boosters || {}) },
        auto: { ...DEFAULT_DATA.auto, ...(parsed.auto || {}) },
        unlockedColors: Array.isArray(parsed.unlockedColors)
          ? parsed.unlockedColors
          : [...DEFAULT_DATA.unlockedColors],
        unlockedRings: Array.isArray(parsed.unlockedRings)
          ? parsed.unlockedRings
          : [...DEFAULT_DATA.unlockedRings],
        unlockedEffects: Array.isArray(parsed.unlockedEffects)
          ? parsed.unlockedEffects
          : [...DEFAULT_DATA.unlockedEffects],
        claimedMilestones: Array.isArray(parsed.claimedMilestones)
          ? parsed.claimedMilestones
          : []
      });
    } catch (e) {
      console.error('Failed to restore saved data', e);
    }
  }

  // Migrate legacy running flag if present
  if (!data.auto.running && localStorage.getItem('running') === 'true') {
    data.auto.running = true;
    data.auto.lastTickAt = data.auto.lastTickAt || Date.now();
  }
}

export function saveData() {
  if (!browser) return;
  try {
    localStorage.setItem('data', JSON.stringify(data));
    localStorage.setItem('running', String(Boolean(data.auto.running)));
    lastSaveAt = Date.now();
  } catch (e) {
    console.error('Failed to save data', e);
  }
}

function scheduleSave(immediate = false) {
  if (!browser) return;
  const now = Date.now();
  if (immediate || now - lastSaveAt >= 500) {
    clearTimeout(saveDebounceTimer);
    saveData();
    return;
  }
  clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(() => {
    saveData();
  }, 400);
}

function finalizeDayHistory(dayStr, count) {
  if (!browser || !dayStr) return;
  try {
    const history = JSON.parse(localStorage.getItem('daily') ?? '{}');
    history[dayStr] = {
      date: dayStr,
      count,
      timestamp: new Date(dayStr).getTime()
    };
    localStorage.setItem('daily', JSON.stringify(history));
  } catch (e) {
    console.error('Failed to save history', e);
  }
}

export function checkAndResetDay(nowMs = Date.now()) {
  if (!browser) return;

  const now = new Date(nowMs);
  const todayStr = now.toDateString();
  const savedDay = localStorage.getItem('day');
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayStr = yesterday.toDateString();

  if (savedDay && savedDay !== todayStr) {
    if (savedDay === yesterdayStr && data.dailyCount > 0) {
      data.streak++;
      if (data.streak > data.longestStreak) data.longestStreak = data.streak;
      triggerToast(`🔥 ${data.streak} day streak!`);
    } else if (savedDay !== yesterdayStr) {
      data.streak = 0;
    }
    finalizeDayHistory(savedDay, data.dailyCount);
    data.dailyCount = 0;
    localStorage.setItem('day', todayStr);
    data.lastActiveDay = todayStr;
    saveData();
  } else if (!savedDay) {
    localStorage.setItem('day', todayStr);
    data.lastActiveDay = todayStr;
  }
}

function awardCoins(amount) {
  if (amount <= 0) return 0;
  data.coins += amount;
  data.totalCoinsEarned += amount;
  return amount;
}

function applyLevelUp(source = 'manual', now = Date.now()) {
  const oldLevel = data.level;
  let coinsGained = 0;
  while (data.exp >= getRequiredXp(data.level)) {
    data.exp = Math.round((data.exp - getRequiredXp(data.level)) * 100) / 100;
    data.level++;
    coinsGained += getLevelCoinReward(data.level, source, now);
  }
  if (coinsGained > 0) {
    awardCoins(coinsGained);
  }
  return {
    leveledUp: data.level > oldLevel,
    newLevel: data.level,
    coinsGained
  };
}

export function applyCounts(totalDelta, { source = 'manual', dailyDelta = totalDelta, silent = false, now = Date.now() } = {}) {
  if (!browser || totalDelta <= 0) {
    return { coinsEarned: 0, malasCompleted: 0, leveledUp: false };
  }

  const oldCount = data.count;
  const newCount = oldCount + totalDelta;
  data.count = newCount;
  data.dailyCount += dailyDelta;
  data.lastActiveDay = new Date(now).toDateString();

  // XP gain
  const xpGain = totalDelta * getXpMultiplier(source, now);
  data.exp = Math.round((data.exp + xpGain) * 100) / 100;

  let totalCoinsFromAction = 0;
  const messages = [];

  // Level up check
  const lvlRes = applyLevelUp(source, now);
  if (lvlRes.leveledUp) {
    totalCoinsFromAction += lvlRes.coinsGained;
    messages.push(`Lv.${lvlRes.newLevel} (+${lvlRes.coinsGained} coins)`);
  }

  // Mala (108 beads) completion rewards
  const malasCompleted = Math.floor(newCount / 108) - Math.floor(oldCount / 108);
  if (malasCompleted > 0) {
    const malaCoins = malasCompleted * getMalaCoinReward(source, now);
    awardCoins(malaCoins);
    totalCoinsFromAction += malaCoins;
    messages.push(
      malasCompleted === 1
        ? `📿 108 Mala! +${malaCoins} coins`
        : `📿 ${malasCompleted} Malas! +${malaCoins} coins`
    );
  }

  // Lifetime milestones
  for (const m of MILESTONES) {
    if (m > oldCount && m <= newCount && !data.claimedMilestones.includes(m)) {
      data.claimedMilestones.push(m);
      const baseMilestone = m === 108 ? 10 : Math.floor(m / 100);
      const reward = Math.max(5, Math.round(baseMilestone * getCoinMultiplier(source, now)));
      awardCoins(reward);
      totalCoinsFromAction += reward;
      messages.push(`🎯 ${m.toLocaleString()} milestone! +${reward} coins`);
    }
  }

  // Daily goal reward (once per day)
  const todayStr = new Date(now).toDateString();
  if (data.dailyCount >= data.dailyGoal && data.lastGoalRewardDay !== todayStr) {
    data.lastGoalRewardDay = todayStr;
    localStorage.setItem('goalShown', todayStr);
    const goalReward = Math.max(10, Math.round(25 * getCoinMultiplier(source, now)));
    awardCoins(goalReward);
    totalCoinsFromAction += goalReward;
    messages.push(`🏆 Daily Goal! +${goalReward} coins`);
  }

  if (!silent && messages.length > 0) {
    // Prioritize most notable message
    triggerToast(messages[messages.length - 1]);
  }

  return {
    coinsEarned: totalCoinsFromAction,
    malasCompleted,
    leveledUp: lvlRes.leveledUp
  };
}

export function performManualTap() {
  if (!browser) return 0;
  checkAndResetDay();
  const tapAmount = getEffectiveTapPower();
  if (data.haptics && typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(10);
  }
  applyCounts(tapAmount, { source: 'manual' });
  scheduleSave(false);
  return tapAmount;
}

export function syncAutoCount({ showCatchupToast = false } = {}) {
  if (!browser || !data.auto.running) {
    updateTickProgress();
    return 0;
  }

  const now = Date.now();
  runtime.now = now;
  const intervalMs = getAutoIntervalMs();

  if (!data.auto.lastTickAt) {
    data.auto.lastTickAt = now;
    updateTickProgress(now);
    return 0;
  }

  const elapsed = Math.max(0, now - data.auto.lastTickAt);
  const totalMs = elapsed + (data.auto.remainderMs || 0);
  const ticks = Math.floor(totalMs / intervalMs);

  data.auto.remainderMs = totalMs % intervalMs;
  const prevTickAt = data.auto.lastTickAt;
  data.auto.lastTickAt = now;

  if (ticks > 0) {
    const savedDay = localStorage.getItem('day');
    const todayStr = new Date(now).toDateString();
    let coinsEarned = 0;

    if (savedDay && savedDay !== todayStr) {
      // Split ticks across midnight so yesterday's history stays accurate
      const savedDayDate = new Date(savedDay);
      savedDayDate.setHours(24, 0, 0, 0);
      const midnightMs = savedDayDate.getTime();

      if (!Number.isNaN(midnightMs) && prevTickAt < midnightMs && now > midnightMs && now > prevTickAt) {
        const ratio = (midnightMs - prevTickAt) / (now - prevTickAt);
        const yesterdayTicks = Math.min(ticks, Math.max(0, Math.floor(ticks * ratio)));
        const todayTicks = ticks - yesterdayTicks;

        if (yesterdayTicks > 0) {
          const res1 = applyCounts(yesterdayTicks, {
            source: 'auto',
            dailyDelta: yesterdayTicks,
            silent: true,
            now: midnightMs - 1
          });
          coinsEarned += res1.coinsEarned;
        }

        checkAndResetDay(now);

        if (todayTicks > 0) {
          const res2 = applyCounts(todayTicks, {
            source: 'auto',
            dailyDelta: todayTicks,
            silent: ticks > 3,
            now
          });
          coinsEarned += res2.coinsEarned;
        }
      } else {
        checkAndResetDay(now);
        const res = applyCounts(ticks, {
          source: 'auto',
          dailyDelta: ticks,
          silent: ticks > 3,
          now
        });
        coinsEarned += res.coinsEarned;
      }
    } else {
      checkAndResetDay(now);
      const res = applyCounts(ticks, {
        source: 'auto',
        dailyDelta: ticks,
        silent: ticks > 3,
        now
      });
      coinsEarned += res.coinsEarned;
    }

    data.auto.sessionCount = (data.auto.sessionCount || 0) + ticks;
    scheduleSave(ticks >= 3);

    if (showCatchupToast && ticks >= 2) {
      const coinPart = coinsEarned > 0 ? ` (+${coinsEarned} coins)` : '';
      triggerToast(`⏱️ Synced +${ticks.toLocaleString()} Auto-Japs while away${coinPart}`);
    }
  }

  updateTickProgress(now);
  return ticks;
}

function updateTickProgress(now = Date.now()) {
  if (!data.auto.running || !data.auto.lastTickAt) {
    runtime.tickProgress = 0;
    runtime.remainingSec = data.auto.intervalSec || 1;
    return;
  }
  const intervalMs = getAutoIntervalMs();
  const elapsed = Math.max(0, now - data.auto.lastTickAt) + (data.auto.remainderMs || 0);
  const mod = elapsed % intervalMs;
  runtime.tickProgress = Math.min(1, Math.max(0, mod / intervalMs));
  runtime.remainingSec = Math.max(0, (intervalMs - mod) / 1000);
}

function startBackgroundDrivers() {
  if (!browser) return;
  stopBackgroundDrivers();

  if (!worker) {
    try {
      const workerCode = `
        let timer = null;
        self.onmessage = (e) => {
          if (e.data === 'start') {
            if (timer) clearInterval(timer);
            timer = setInterval(() => self.postMessage('tick'), 200);
          } else if (e.data === 'stop') {
            if (timer) clearInterval(timer);
            timer = null;
          }
        };
      `;
      const blob = new Blob([workerCode], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      worker = new Worker(url);
      URL.revokeObjectURL(url);
      worker.onmessage = () => {
        if (data.auto.running) syncAutoCount();
      };
    } catch {
      worker = null;
    }
  }

  if (worker) {
    worker.postMessage('start');
  }

  fallbackTimer = setInterval(() => {
    if (data.auto.running) syncAutoCount();
  }, 250);

  const animate = () => {
    if (!data.auto.running) {
      rafId = null;
      return;
    }
    if (document.visibilityState === 'visible') {
      syncAutoCount();
    }
    rafId = requestAnimationFrame(animate);
  };
  rafId = requestAnimationFrame(animate);
}

function stopBackgroundDrivers() {
  if (worker) {
    worker.postMessage('stop');
  }
  if (fallbackTimer) {
    clearInterval(fallbackTimer);
    fallbackTimer = null;
  }
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

export function startAuto() {
  if (!browser) return;
  const now = Date.now();
  data.auto.running = true;
  data.auto.lastTickAt = now;
  data.auto.startedAt = now;
  data.auto.remainderMs = 0;
  data.auto.sessionCount = 0;
  saveData();
  startBackgroundDrivers();
  updateTickProgress(now);
}

export function stopAuto() {
  if (!browser) return;
  syncAutoCount();
  data.auto.running = false;
  data.auto.lastTickAt = null;
  data.auto.remainderMs = 0;
  stopBackgroundDrivers();
  updateTickProgress();
  saveData();
}

export function toggleAuto() {
  if (data.auto.running) stopAuto();
  else startAuto();
}

export function setAutoInterval(sec) {
  const num = Number(sec);
  if (!Number.isFinite(num)) return;
  const clamped = Math.round(Math.min(60, Math.max(0.1, num)) * 10) / 10;
  if (data.auto.running) {
    syncAutoCount();
  }
  data.auto.intervalSec = clamped;
  data.auto.remainderMs = 0;
  updateTickProgress();
  saveData();
}

export function resetAutoSession() {
  data.auto.sessionCount = 0;
  data.auto.startedAt = data.auto.running ? Date.now() : null;
  saveData();
}

export async function toggleWakeLock() {
  if (!browser || !('wakeLock' in navigator)) return;
  try {
    if (wakeLockSentinel) {
      await wakeLockSentinel.release();
      wakeLockSentinel = null;
      runtime.wakeLockActive = false;
      triggerToast('Screen wake lock released');
    } else {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      runtime.wakeLockActive = true;
      wakeLockSentinel.addEventListener('release', () => {
        wakeLockSentinel = null;
        runtime.wakeLockActive = false;
      });
      triggerToast('Screen will stay awake while visible');
    }
  } catch (e) {
    runtime.wakeLockActive = false;
    triggerToast('Wake lock unavailable on this browser');
  }
}

export function buyUpgrade(upgrade) {
  const current = data.upgrades[upgrade.id] || 0;
  const cost = getUpgradeCost(upgrade, current);
  if (cost === null) return { ok: false, reason: 'Already at max level' };
  if (data.coins < cost) return { ok: false, reason: 'Insufficient coins' };

  data.coins -= cost;
  data.upgrades[upgrade.id] = current + 1;
  saveData();
  return { ok: true, newLevel: current + 1 };
}

export function buyBooster(booster) {
  if (data.coins < booster.cost) return { ok: false, reason: 'Insufficient coins' };
  const now = Date.now();
  data.coins -= booster.cost;
  const currentUntil = data.boosters[booster.field] || 0;
  const baseTime = currentUntil > now ? currentUntil : now;
  data.boosters[booster.field] = baseTime + booster.durationMs;
  runtime.now = now;
  saveData();
  return { ok: true };
}

export function initApp() {
  if (!browser || runtime.initialized) return () => {};
  runtime.initialized = true;
  runtime.wakeLockSupported = 'wakeLock' in navigator;

  restore();

  if (data.auto.running) {
    startBackgroundDrivers();
    syncAutoCount({ showCatchupToast: true });
  } else {
    checkAndResetDay();
  }

  clockTimer = setInterval(() => {
    runtime.now = Date.now();
  }, 1000);

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      runtime.now = Date.now();
      if (data.auto.running) {
        syncAutoCount({ showCatchupToast: true });
        startBackgroundDrivers();
      } else {
        checkAndResetDay();
      }
    } else {
      if (data.auto.running) {
        syncAutoCount();
      }
      saveData();
    }
  };

  const onFocusOrPageShow = () => {
    runtime.now = Date.now();
    if (data.auto.running) {
      syncAutoCount({ showCatchupToast: true });
    } else {
      checkAndResetDay();
    }
  };

  const onPageHideOrUnload = () => {
    if (data.auto.running) {
      syncAutoCount();
    }
    saveData();
  };

  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('focus', onFocusOrPageShow);
  window.addEventListener('pageshow', onFocusOrPageShow);
  window.addEventListener('pagehide', onPageHideOrUnload);
  window.addEventListener('beforeunload', onPageHideOrUnload);

  return () => {
    stopBackgroundDrivers();
    clearInterval(clockTimer);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('focus', onFocusOrPageShow);
    window.removeEventListener('pageshow', onFocusOrPageShow);
    window.removeEventListener('pagehide', onPageHideOrUnload);
    window.removeEventListener('beforeunload', onPageHideOrUnload);
    runtime.initialized = false;
  };
}
