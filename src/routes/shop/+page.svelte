<script>
import { fade } from 'svelte/transition';
import {
  data,
  runtime,
  saveData,
  triggerToast,
  buyUpgrade,
  buyBooster,
  getCoinMultiplier,
  getXpMultiplier,
  getMalaCoinReward,
  getLevelCoinReward
} from '$lib/state.svelte.js';
import {
  TEXT_STYLES,
  RING_THEMES,
  TAP_EFFECTS,
  UPGRADES,
  BOOSTERS,
  getUpgradeCost
} from '$lib/shopCatalog.js';
import CircularProgress from '$lib/components/CircularProgress.svelte';
import CoinIcon from '~icons/material-symbols/monetization-on-outline-rounded';
import UpgradeIcon from '~icons/material-symbols/trending-up';
import BoltIcon from '~icons/material-symbols/bolt';
import PaletteIcon from '~icons/material-symbols/palette-outline';
import FlareIcon from '~icons/material-symbols/flare';
import CheckIcon from '~icons/material-symbols/check-circle';
import VibrateIcon from '~icons/material-symbols/mobile-vibrate-outline-rounded';

let activeTab = $state('upgrades');

const tabs = [
  { id: 'upgrades', label: 'Upgrades', icon: UpgradeIcon },
  { id: 'boosters', label: 'Boosters', icon: BoltIcon },
  { id: 'styles', label: 'Text Styles', icon: PaletteIcon },
  { id: 'themes', label: 'Rings & FX', icon: FlareIcon }
];

let coinMult = $derived(getCoinMultiplier('manual', runtime.now));
let xpMult = $derived(getXpMultiplier('manual', runtime.now));
let malaReward = $derived(getMalaCoinReward('manual', runtime.now));
let nextLevelReward = $derived(getLevelCoinReward(data.level + 1, 'manual', runtime.now));

function formatRemaining(untilMs) {
  const diff = Math.max(0, untilMs - runtime.now);
  if (diff <= 0) return null;
  const totalSec = Math.ceil(diff / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

function handleColor(item) {
  if (data.unlockedColors.includes(item.class)) {
    data.setColor = item.class;
    saveData();
    triggerToast(`Applied ${item.name}`);
    return;
  }
  if (data.coins < item.cost) return triggerToast('Insufficient coins');
  data.coins -= item.cost;
  data.unlockedColors.push(item.class);
  data.setColor = item.class;
  saveData();
  triggerToast(`Unlocked ${item.name}!`);
}

function handleRing(ring) {
  if (data.unlockedRings.includes(ring.id)) {
    data.setRing = ring.id;
    saveData();
    triggerToast(`Equipped ${ring.name} ring`);
    return;
  }
  if (data.coins < ring.cost) return triggerToast('Insufficient coins');
  data.coins -= ring.cost;
  data.unlockedRings.push(ring.id);
  data.setRing = ring.id;
  saveData();
  triggerToast(`Unlocked ${ring.name} ring!`);
}

function handleEffect(fx) {
  if (data.unlockedEffects.includes(fx.id)) {
    data.setEffect = fx.id;
    saveData();
    triggerToast(`Equipped ${fx.name} effect`);
    return;
  }
  if (data.coins < fx.cost) return triggerToast('Insufficient coins');
  data.coins -= fx.cost;
  data.unlockedEffects.push(fx.id);
  data.setEffect = fx.id;
  saveData();
  triggerToast(`Unlocked ${fx.name}!`);
}

function handleUpgrade(upgrade) {
  const res = buyUpgrade(upgrade);
  if (!res.ok) {
    triggerToast(res.reason);
    return;
  }
  triggerToast(`Upgraded ${upgrade.name} to Lv.${res.newLevel}!`);
}

function handleBooster(booster) {
  const res = buyBooster(booster);
  if (!res.ok) {
    triggerToast(res.reason);
    return;
  }
  triggerToast(`⚡ ${booster.name} active for 15m!`);
}

function toggleHaptics() {
  data.haptics = !data.haptics;
  saveData();
  triggerToast(data.haptics ? 'Tap vibration enabled' : 'Tap vibration disabled');
}
</script>

<div class="min-h-full bg-surface p-4 md:p-6 max-w-5xl mx-auto pb-20">
  <!-- Sticky Header -->
  <header class="sticky top-2 z-20 mb-5 flex items-center justify-between rounded-full bg-surface-container/85 px-5 py-3 backdrop-blur-md shadow-sm border border-outline-variant/20">
    <div>
      <h1 class="text-xl sm:text-2xl font-black text-on-surface leading-tight">Shop</h1>
      <p class="text-[11px] text-on-surface-variant hidden sm:block">
        Coin ×{coinMult.toFixed(2)} • XP ×{xpMult.toFixed(2)}
      </p>
    </div>

    <div class="flex items-center gap-2 rounded-full bg-secondary-container px-3.5 py-1.5 text-on-secondary-container">
      <CoinIcon class="text-base text-amber-300" />
      <span class="text-sm font-bold tabular-nums">{data.coins.toLocaleString()}</span>
    </div>
  </header>

  <!-- Economy / Earning Summary Card -->
  <div class="mb-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-3xl bg-surface-container-low p-3.5 border border-outline-variant/20">
    <div class="rounded-2xl bg-surface-container p-2.5">
      <p class="text-[10px] uppercase tracking-wider text-on-surface-variant">108 Mala</p>
      <p class="text-sm font-bold text-amber-300 mt-0.5">+{malaReward} coins</p>
    </div>
    <div class="rounded-2xl bg-surface-container p-2.5">
      <p class="text-[10px] uppercase tracking-wider text-on-surface-variant">Next Level</p>
      <p class="text-sm font-bold text-primary mt-0.5">+{nextLevelReward} coins</p>
    </div>
    <div class="rounded-2xl bg-surface-container p-2.5">
      <p class="text-[10px] uppercase tracking-wider text-on-surface-variant">Coin Mult</p>
      <p class="text-sm font-bold text-on-surface mt-0.5">×{coinMult.toFixed(2)}</p>
    </div>
    <div class="rounded-2xl bg-surface-container p-2.5">
      <p class="text-[10px] uppercase tracking-wider text-on-surface-variant">Streak Bonus</p>
      <p class="text-sm font-bold text-emerald-400 mt-0.5">+{Math.min(data.streak || 0, 10) * 5}%</p>
    </div>
  </div>

  <!-- Category Tabs -->
  <div class="flex gap-2 overflow-x-auto pb-2 mb-5 no-scrollbar">
    {#each tabs as tab}
      {@const Icon = tab.icon}
      {@const selected = activeTab === tab.id}
      <button
        type="button"
        onclick={() => (activeTab = tab.id)}
        class="flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition {selected
          ? 'bg-primary text-on-primary shadow-sm'
          : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'}"
      >
        <Icon class="text-base" />
        <span>{tab.label}</span>
      </button>
    {/each}
  </div>

  <!-- Upgrades Tab -->
  {#if activeTab === 'upgrades'}
    <section class="grid grid-cols-1 md:grid-cols-2 gap-3" in:fade={{ duration: 150 }}>
      {#each UPGRADES as upg}
        {@const level = data.upgrades[upg.id] || 0}
        {@const maxed = level >= upg.maxLevel}
        {@const cost = getUpgradeCost(upg, level)}
        {@const canAfford = !maxed && data.coins >= cost}

        <div class="flex flex-col justify-between gap-4 rounded-3xl bg-surface-container-low p-4 border border-outline-variant/20">
          <div>
            <div class="flex items-start justify-between gap-2">
              <div>
                <h3 class="text-base font-bold text-on-surface">{upg.name}</h3>
                <p class="text-xs text-on-surface-variant mt-0.5">{upg.description}</p>
              </div>
              <span class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold {maxed
                ? 'bg-emerald-400/15 text-emerald-400'
                : 'bg-surface-container-high text-primary'}">
                Lv.{level}/{upg.maxLevel}
              </span>
            </div>

            <!-- Progress dots / bar -->
            <div class="mt-3 h-1.5 w-full rounded-full bg-surface-container-highest overflow-hidden">
              <div
                class="h-full rounded-full bg-primary transition-all duration-300"
                style="width: {(level / upg.maxLevel) * 100}%"
              ></div>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 pt-1">
            <div class="text-xs">
              <span class="text-on-surface-variant">Current: </span>
              <span class="font-semibold text-on-surface">{upg.effectText(level)}</span>
              {#if !maxed}
                <span class="text-primary ml-1.5">→ {upg.effectText(level + 1)}</span>
              {/if}
            </div>

            <button
              type="button"
              disabled={maxed || !canAfford}
              onclick={() => handleUpgrade(upg)}
              class="flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold transition active:scale-95 disabled:opacity-45 {maxed
                ? 'bg-surface-container-high text-emerald-400'
                : canAfford
                  ? 'bg-primary text-on-primary hover:brightness-110'
                  : 'bg-surface-container-high text-on-surface-variant'}"
            >
              {#if maxed}
                <CheckIcon class="text-sm" />
                <span>Maxed</span>
              {:else}
                <CoinIcon class="text-sm" />
                <span>{cost.toLocaleString()}</span>
              {/if}
            </button>
          </div>
        </div>
      {/each}
    </section>
  {/if}

  <!-- Boosters Tab -->
  {#if activeTab === 'boosters'}
    <section class="grid grid-cols-1 md:grid-cols-3 gap-3" in:fade={{ duration: 150 }}>
      {#each BOOSTERS as b}
        {@const remaining = formatRemaining(data.boosters[b.field] || 0)}
        {@const canAfford = data.coins >= b.cost}

        <div class="flex flex-col justify-between gap-4 rounded-3xl bg-surface-container-low p-4 border {remaining
          ? 'border-amber-400/50 bg-amber-400/5'
          : 'border-outline-variant/20'}">
          <div>
            <div class="flex items-center justify-between gap-2">
              <span class="size-9 rounded-2xl flex items-center justify-center bg-amber-400/15 text-amber-300">
                <BoltIcon class="text-xl" />
              </span>
              {#if remaining}
                <span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-400/20 text-amber-300 tabular-nums">
                  {remaining} left
                </span>
              {:else}
                <span class="px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface-container-high text-on-surface-variant">
                  15 min
                </span>
              {/if}
            </div>

            <h3 class="text-base font-bold text-on-surface mt-3">{b.name}</h3>
            <p class="text-xs text-on-surface-variant mt-1">{b.description}</p>
          </div>

          <button
            type="button"
            disabled={!canAfford}
            onclick={() => handleBooster(b)}
            class="w-full py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-45 {canAfford
              ? 'bg-primary text-on-primary hover:brightness-110'
              : 'bg-surface-container-high text-on-surface-variant'}"
          >
            <CoinIcon class="text-sm" />
            <span>{remaining ? `Extend +15m (${b.cost})` : `Activate (${b.cost})`}</span>
          </button>
        </div>
      {/each}
    </section>
  {/if}

  <!-- Text Styles Tab -->
  {#if activeTab === 'styles'}
    <section in:fade={{ duration: 150 }}>
      <div class="mb-4 rounded-3xl bg-surface-container-low p-5 text-center border border-outline-variant/20">
        <p class="text-[11px] uppercase tracking-wider text-on-surface-variant mb-1">Live Preview</p>
        <p class="text-4xl sm:text-5xl font-bold {data.setColor || 'text-on-surface'}">
          {data.nam || 'नाम जप'}
        </p>
      </div>

      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {#each TEXT_STYLES as c}
          {@const unlocked = data.unlockedColors.includes(c.class)}
          {@const active = data.setColor === c.class}

          <button
            type="button"
            onclick={() => handleColor(c)}
            disabled={!unlocked && data.coins < c.cost}
            class="group relative flex flex-col gap-3 overflow-hidden rounded-3xl bg-surface-container-low p-4 text-left transition-all duration-300 hover:rounded-2xl hover:bg-surface-container-high active:scale-[0.98] disabled:opacity-45 {active
              ? 'ring-2 ring-primary'
              : 'border border-outline-variant/15'}"
          >
            <div class="flex items-center justify-between w-full">
              <span class="rounded-2xl py-1 text-3xl font-bold {c.class}">Aa</span>
              <span class="text-[10px] px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant">
                {c.tier}
              </span>
            </div>

            <div class="flex w-full items-end justify-between">
              <div>
                <p class="text-sm font-semibold text-on-surface">{c.name}</p>
                <p class="text-xs text-on-surface-variant/80">
                  {active ? 'Equipped' : unlocked ? 'Owned' : `${c.cost.toLocaleString()} coins`}
                </p>
              </div>
              {#if active}
                <CheckIcon class="text-base text-primary" />
              {/if}
            </div>
          </button>
        {/each}
      </div>
    </section>
  {/if}

  <!-- Ring Themes & Effects Tab -->
  {#if activeTab === 'themes'}
    <section class="space-y-6" in:fade={{ duration: 150 }}>
      <div>
        <h2 class="text-sm font-semibold text-on-surface-variant mb-3 px-1">Progress Ring Themes</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {#each RING_THEMES as ring}
            {@const unlocked = data.unlockedRings.includes(ring.id)}
            {@const active = data.setRing === ring.id}

            <button
              type="button"
              onclick={() => handleRing(ring)}
              disabled={!unlocked && data.coins < ring.cost}
              class="flex items-center gap-4 rounded-3xl bg-surface-container-low p-4 text-left transition hover:bg-surface-container-high active:scale-[0.98] disabled:opacity-45 {active
                ? 'ring-2 ring-primary'
                : 'border border-outline-variant/15'}"
            >
              <CircularProgress
                size={54}
                stroke={7}
                value={72}
                max={100}
                ringClass={ring.ringClass || ring.previewClass}
              >
                <span class="text-[10px] font-bold">72%</span>
              </CircularProgress>

              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-1">
                  <p class="text-sm font-bold text-on-surface truncate">{ring.name}</p>
                  {#if active}
                    <CheckIcon class="text-base text-primary shrink-0" />
                  {/if}
                </div>
                <p class="text-[11px] text-on-surface-variant line-clamp-2 mt-0.5">{ring.description}</p>
                <p class="text-xs font-semibold mt-1.5 {unlocked ? 'text-primary' : 'text-amber-300'}">
                  {active ? 'Equipped' : unlocked ? 'Tap to equip' : `${ring.cost} coins`}
                </p>
              </div>
            </button>
          {/each}
        </div>
      </div>

      <div>
        <h2 class="text-sm font-semibold text-on-surface-variant mb-3 px-1">Tap Effects & Haptics</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {#each TAP_EFFECTS as fx}
            {@const unlocked = data.unlockedEffects.includes(fx.id)}
            {@const active = data.setEffect === fx.id}

            <button
              type="button"
              onclick={() => handleEffect(fx)}
              disabled={!unlocked && data.coins < fx.cost}
              class="flex flex-col justify-between gap-2 rounded-3xl bg-surface-container-low p-4 text-left transition hover:bg-surface-container-high active:scale-[0.98] disabled:opacity-45 {active
                ? 'ring-2 ring-primary'
                : 'border border-outline-variant/15'}"
            >
              <div class="flex items-center justify-between">
                <span class="text-sm font-bold text-on-surface">{fx.name}</span>
                {#if active}
                  <CheckIcon class="text-base text-primary" />
                {/if}
              </div>
              <p class="text-xs text-on-surface-variant">{fx.description}</p>
              <p class="text-xs font-semibold mt-1 {unlocked ? 'text-primary' : 'text-amber-300'}">
                {active ? 'Equipped' : unlocked ? 'Owned' : `${fx.cost} coins`}
              </p>
            </button>
          {/each}

          <!-- Free Haptics Toggle -->
          <button
            type="button"
            onclick={toggleHaptics}
            class="flex flex-col justify-between gap-2 rounded-3xl bg-surface-container-low p-4 text-left transition hover:bg-surface-container-high active:scale-[0.98] border border-outline-variant/15"
          >
            <div class="flex items-center justify-between">
              <span class="text-sm font-bold text-on-surface">Tap Vibration</span>
              <VibrateIcon class="text-lg {data.haptics ? 'text-primary' : 'text-on-surface-variant'}" />
            </div>
            <p class="text-xs text-on-surface-variant">Subtle haptic pulse on every manual tap.</p>
            <p class="text-xs font-semibold mt-1 {data.haptics ? 'text-emerald-400' : 'text-on-surface-variant'}">
              {data.haptics ? 'Enabled' : 'Disabled'}
            </p>
          </button>
        </div>
      </div>
    </section>
  {/if}
</div>
