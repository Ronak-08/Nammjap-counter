<script>
import { browser } from '$app/environment';
import { onMount } from 'svelte';
import { fade, fly } from 'svelte/transition';
import {
  data,
  runtime,
  saveData,
  getRequiredXp,
  getEffectiveTapPower,
  performManualTap,
  triggerToast
} from '$lib/state.svelte.js';
import { getRingTheme } from '$lib/shopCatalog.js';
import Modal from '$lib/components/Modal.svelte';
import Button from '$lib/components/Button.svelte';
import CircularProgress from '$lib/components/CircularProgress.svelte';
import AutoCountTimer from '$lib/components/AutoCountTimer.svelte';
import CoinIcon from '~icons/material-symbols/monetization-on-outline-rounded';
import BoltIcon from '~icons/material-symbols/bolt';
import TuneIcon from '~icons/material-symbols/tune';

let showGoalModal = $state(false);
let autoMode = $state(false);
let floatingTaps = $state([]);

let reqXp = $derived(getRequiredXp(data.level));
let textColorClass = $derived(data.setColor || 'text-on-surface');
let activeRingTheme = $derived(getRingTheme(data.setRing));
let malaCount = $derived(Math.floor(data.count / 108));
let malaBead = $derived(data.count % 108);
let tapPower = $derived(getEffectiveTapPower());
let hasActiveBooster = $derived(
  (data.boosters?.doubleCoinsUntil || 0) > runtime.now ||
    (data.boosters?.doubleXpUntil || 0) > runtime.now ||
    (data.boosters?.autoAuraUntil || 0) > runtime.now
);

let rankTag = $derived.by(() => {
  const n = data.count;
  if (n >= 1_000_000) return 'Japo';
  if (n >= 100_000) return 'Master';
  if (n >= 50_000) return 'Pro Mode';
  if (n >= 25_000) return 'Rising';
  if (n >= 10_000) return 'Serious';
  if (n >= 5_000) return 'Keep Going!';
  if (n >= 2_000) return 'Grinding';
  if (n >= 1_000) return 'Starter';
  return 'New';
});

function spawnTapVisual(e, amount) {
  if (data.setEffect === 'classic') return;
  const x = e.clientX || window.innerWidth / 2;
  const y = e.clientY || window.innerHeight / 2;
  const id = `${Date.now()}-${Math.random()}`;
  floatingTaps.push({ id, x, y, amount, effect: data.setEffect });
  setTimeout(() => {
    floatingTaps = floatingTaps.filter((t) => t.id !== id);
  }, 650);
}

function handleCanvasTap(e) {
  if (!browser) return;
  const added = performManualTap();
  if (added > 0) {
    spawnTapVisual(e, added);
  }
}

function handleGoalSave() {
  const val = Number(data.dailyGoal);
  if (!val || val < 108 || val > 1_000_000) {
    triggerToast('Goal must be between 108 and 1,000,000');
    return;
  }
  saveData();
  showGoalModal = false;
  triggerToast(`Daily goal set to ${val.toLocaleString()}`);
}

function toggleTapMultiplier(e) {
  e.stopPropagation();
  data.useTapMultiplier = !data.useTapMultiplier;
  saveData();
}

onMount(() => {
  if (!browser) return;
  const alreadyShown = localStorage.getItem('modalShown');
  if (!alreadyShown) {
    showGoalModal = true;
    localStorage.setItem('modalShown', 'true');
  }
});
</script>

<Modal bind:show={showGoalModal}>
  <div class="flex flex-col gap-3 p-1">
    <h2 class="text-2xl font-normal mb-1 text-on-surface">Daily Goal</h2>
    <p class="text-xs text-on-surface-variant mb-2">
      Set your daily Jap target (108 = 1 Mala). Completing your goal awards bonus coins!
    </p>

    <input
      type="number"
      bind:value={data.dailyGoal}
      min="108"
      max="1000000"
      required
      class="peer w-full rounded-xl bg-surface-container-highest px-3 py-2.5 text-lg text-on-surface outline-none ring-2 ring-transparent transition-all focus:ring-primary invalid:ring-error invalid:text-error"
      placeholder="Target Amount"
    />

    <div class="flex flex-wrap gap-1.5 mt-1">
      {#each [108, 540, 1000, 2160, 5000, 10800] as preset}
        <button
          type="button"
          onclick={() => (data.dailyGoal = preset)}
          class="px-2.5 py-1 rounded-full text-xs font-medium bg-surface-container text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface transition"
        >
          {preset.toLocaleString()}
        </button>
      {/each}
    </div>

    <div class="flex w-full mt-4 justify-end gap-2">
      <Button class="px-4" variant="text" onclick={() => (showGoalModal = false)}>Cancel</Button>
      <Button class="px-4" onclick={handleGoalSave}>Set</Button>
    </div>
  </div>
</Modal>

<!-- Visual Tap Effects -->
{#each floatingTaps as tap (tap.id)}
  <div
    class="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-1/2 select-none"
    style="left: {tap.x}px; top: {tap.y}px;"
  >
    {#if tap.effect === 'lotus_aura'}
      <div
        class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-16 rounded-full border-2 border-amber-300/70 animate-ping"
      ></div>
    {/if}
    <span
      in:fly={{ y: 0, duration: 100 }}
      out:fade={{ duration: 400 }}
      class="block text-lg font-bold {tap.effect === 'lotus_aura'
        ? 'text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.7)]'
        : 'text-primary'} -translate-y-6 transition-transform duration-500"
    >
      +{tap.amount}
    </span>
  </div>
{/each}

<!-- Main Tap Canvas -->
<div
  role="button"
  tabindex="0"
  aria-label="Tap anywhere to count Jap"
  onkeydown={(e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      handleCanvasTap(e);
    }
  }}
  onclick={handleCanvasTap}
  class="relative flex min-h-full p-2 md:p-5 flex-col select-none cursor-pointer"
>
  <!-- Top Bar -->
  <header
    class="relative z-10 flex justify-between lg:w-[80%] lg:mx-auto items-center bg-surface-container/75 backdrop-blur-md rounded-full px-3 py-2 border border-outline-variant/20"
    role="presentation"
    onclick={(e) => e.stopPropagation()}
  >
    <div class="flex items-center gap-2">
      <CircularProgress
        size={36}
        className="text-xs font-semibold text-on-surface"
        stroke={6}
        value={data.exp}
        max={reqXp}
      >
        <span>{data.level}</span>
      </CircularProgress>
      <div class="hidden sm:flex flex-col leading-tight">
        <span class="text-[11px] font-semibold text-on-surface">Lv. {data.level}</span>
        <span class="text-[10px] text-on-surface-variant">{Math.floor(data.exp)}/{reqXp} XP</span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span class="py-1 shadow-sm px-3 text-xs font-medium rounded-full text-on-surface bg-surface-container-high">
        {rankTag}
      </span>

      {#if hasActiveBooster}
        <a
          href="/shop"
          class="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 text-xs font-semibold border border-amber-400/30 animate-pulse"
        >
          <BoltIcon class="text-sm" />
          <span>Boost</span>
        </a>
      {/if}
    </div>

    <a
      href="/shop"
      class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary-container/80 text-on-secondary-container text-sm font-semibold hover:brightness-110 transition"
      title="Open Shop"
    >
      <CoinIcon class="text-base text-amber-300" />
      <span class="tabular-nums">{data.coins.toLocaleString()}</span>
    </a>
  </header>

  <!-- Center Counter Display -->
  <div class="flex flex-1 items-center justify-center flex-col py-6 pb-28 md:pb-12">
    <div
      class="relative z-10 w-full max-w-2xl"
      role="presentation"
      onclick={(e) => e.stopPropagation()}
    >
      <input
        type="text"
        bind:value={data.nam}
        onchange={saveData}
        placeholder="नाम जप"
        aria-label="Mantra or Name"
        class="text-center font-semibold w-full bg-transparent text-6xl sm:text-7xl md:text-[min(14vw,7.5rem)] leading-tight placeholder:opacity-25 {textColorClass}"
        style="caret-color: currentColor;"
      />
    </div>

    <div class="mt-8 relative flex flex-col items-center">
      <CircularProgress
        size={180}
        stroke={6}
        className="text-4xl font-semibold {textColorClass}"
        ringClass={activeRingTheme.ringClass}
        max={data.dailyGoal}
        value={data.dailyCount}
      >
        <div class="flex flex-col items-center">
          <span class="{textColorClass} tabular-nums">{data.dailyCount.toLocaleString()}</span>
          <span class="text-xs font-normal text-on-surface-variant mt-1">
            Total {data.count.toLocaleString()}
          </span>
        </div>
      </CircularProgress>

      <!-- Mala & Goal Quick Pills -->
      <div
        class="relative z-10 flex flex-wrap items-center justify-center gap-2 mt-5"
        role="presentation"
        onclick={(e) => e.stopPropagation()}
      >
        <div class="px-3 py-1 rounded-full bg-surface-container text-xs text-on-surface-variant border border-outline-variant/20">
          📿 Mala {malaCount} • <span class="text-on-surface font-medium">{malaBead}/108</span>
        </div>

        <button
          type="button"
          onclick={() => (showGoalModal = true)}
          class="flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container text-xs text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high border border-outline-variant/20 transition"
        >
          <TuneIcon class="text-xs" />
          <span>Goal: {data.dailyGoal.toLocaleString()}</span>
        </button>

        {#if (data.upgrades?.tapPower || 0) > 0}
          <button
            type="button"
            onclick={toggleTapMultiplier}
            class="px-3 py-1 rounded-full text-xs font-semibold transition border {data.useTapMultiplier
              ? 'bg-primary-container text-on-primary-container border-primary/30'
              : 'bg-surface-container text-on-surface-variant border-outline-variant/20'}"
          >
            Tap: {tapPower}x
          </button>
        {/if}
      </div>

      <p class="mt-4 text-xs text-on-surface-variant/50">
        Tap anywhere to chant
      </p>
    </div>
  </div>
</div>

<AutoCountTimer bind:open={autoMode} />
