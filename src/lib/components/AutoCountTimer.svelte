<script>
import { fly, fade } from 'svelte/transition';
import {
  data,
  runtime,
  toggleAuto,
  setAutoInterval,
  resetAutoSession,
  toggleWakeLock
} from '$lib/state.svelte.js';
import PlayArrow from '~icons/material-symbols/play-arrow-rounded';
import PauseIcon from '~icons/material-symbols/pause-rounded';
import TimerIcon from '~icons/material-symbols/timer-outline';
import CloseIcon from '~icons/material-symbols/close-rounded';
import AddIcon from '~icons/material-symbols/add-rounded';
import RemoveIcon from '~icons/material-symbols/remove-rounded';
import RestartIcon from '~icons/material-symbols/restart-alt';
import ScreenLockIcon from '~icons/material-symbols/screen-lock-portrait-outline';
import DarkModeIcon from '~icons/material-symbols/dark-mode-outline';

let { open = $bindable(false) } = $props();

const presets = [0.2, 0.5, 1, 1.5, 2, 3, 5];

let intervalSec = $derived(Number(data.auto.intervalSec) || 1);
let ratePerMin = $derived(60 / Math.max(0.1, intervalSec));
let formattedRate = $derived(ratePerMin >= 10 ? Math.round(ratePerMin) : ratePerMin.toFixed(1));
let malaEtaText = $derived.by(() => {
  const totalSec = Math.round(108 * intervalSec);
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins < 60) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
});

let ringRadius = 26;
let ringCircumference = 2 * Math.PI * ringRadius;
let ringOffset = $derived(ringCircumference * (1 - runtime.tickProgress));

function stepInterval(delta) {
  setAutoInterval(Math.round((intervalSec + delta) * 10) / 10);
}

function handleInputChange(e) {
  const val = parseFloat(e.currentTarget.value);
  if (!Number.isNaN(val)) {
    setAutoInterval(val);
  }
}
</script>

<!-- Floating Trigger Button / Running Pill -->
<div
  class="fixed bottom-20 right-4 z-30 md:bottom-8 md:right-8 flex items-center gap-2"
  role="presentation"
  onclick={(e) => e.stopPropagation()}
  onkeydown={(e) => e.stopPropagation()}
>
  {#if data.auto.running && !open}
    <button
      type="button"
      transition:fly={{ y: 12, duration: 200 }}
      onclick={() => toggleAuto()}
      aria-label="Pause Auto-Jap"
      class="flex items-center justify-center size-11 rounded-full bg-error-container text-on-error-container shadow-lg active:scale-95 transition"
    >
      <PauseIcon class="text-xl" />
    </button>
  {/if}

  <button
    type="button"
    onclick={() => (open = !open)}
    aria-label="Toggle Auto-Jap Timer"
    class="flex items-center gap-2.5 rounded-2xl px-4 h-12 shadow-lg transition-all active:scale-95 {data.auto.running
      ? 'bg-primary text-on-primary'
      : 'bg-primary-container text-on-primary-container hover:brightness-110'}"
  >
    <div class="relative flex items-center justify-center">
      <TimerIcon class="text-xl" />
      {#if data.auto.running}
        <span class="absolute -top-1 -right-1 size-2.5 rounded-full bg-emerald-400 ring-2 ring-primary animate-pulse"></span>
      {/if}
    </div>
    <span class="text-sm font-semibold tracking-tight">
      {#if data.auto.running}
        {intervalSec}s • +{data.auto.sessionCount}
      {:else}
        Auto-Jap
      {/if}
    </span>
  </button>
</div>

<!-- Expanded Timer Card -->
{#if open}
  <div
    transition:fly={{ y: 24, duration: 220 }}
    role="dialog"
    aria-label="Auto-Jap Timer Controls"
    tabindex="-1"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.key === 'Escape' && (open = false)}
    class="fixed bottom-35 right-4 left-4 sm:left-auto md:bottom-24 md:right-8 z-30 mx-auto sm:mx-0 w-auto sm:w-[370px] rounded-[28px] bg-surface-container-high/95 backdrop-blur-xl border border-outline-variant/30 p-5 shadow-2xl"
  >
    <!-- Header -->
    <div class="flex items-center justify-between mb-4">
      <div class="flex items-center gap-2.5">
        <div class="flex items-center justify-center size-9 rounded-xl {data.auto.running ? 'bg-primary/20 text-primary' : 'bg-surface-container-highest text-on-surface-variant'}">
          <TimerIcon class="text-xl" />
        </div>
        <div>
          <h3 class="text-sm font-semibold text-on-surface leading-tight">Auto-Jap Timer</h3>
          <div class="flex items-center gap-1.5 mt-0.5">
            {#if data.auto.running}
              <span class="size-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span class="text-[11px] font-medium text-emerald-400">Active • Background Sync</span>
            {:else}
              <span class="size-2 rounded-full bg-on-surface-variant/40"></span>
              <span class="text-[11px] text-on-surface-variant">Paused</span>
            {/if}
          </div>
        </div>
      </div>

      <button
        type="button"
        onclick={() => (open = false)}
        aria-label="Close timer panel"
        class="size-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-on-surface/10 transition"
      >
        <CloseIcon class="text-lg" />
      </button>
    </div>

    <!-- Live Countdown + Metrics Card -->
    <div class="flex items-center gap-4 rounded-2xl bg-surface-container p-3.5 mb-4">
      <div class="relative size-16 shrink-0 flex items-center justify-center">
        <svg class="-rotate-90 size-full" viewBox="0 0 64 64">
          <circle
            class="text-surface-container-highest"
            stroke="currentColor"
            stroke-width="5"
            fill="transparent"
            cx="32"
            cy="32"
            r={ringRadius}
          />
          <circle
            class={data.auto.running ? 'text-primary' : 'text-on-surface-variant/30'}
            stroke="currentColor"
            stroke-width="5"
            stroke-linecap="round"
            fill="transparent"
            cx="32"
            cy="32"
            r={ringRadius}
            stroke-dasharray={ringCircumference}
            stroke-dashoffset={ringOffset}
          />
        </svg>
        <div class="absolute inset-0 flex flex-col items-center justify-center">
          <span class="text-xs font-bold text-on-surface tabular-nums">
            {data.auto.running ? runtime.remainingSec.toFixed(1) : intervalSec.toFixed(1)}s
          </span>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-2 flex-1 text-center">
        <div class="rounded-xl bg-surface-container-high/70 px-1.5 py-2">
          <p class="text-[10px] text-on-surface-variant uppercase tracking-wider">Pace</p>
          <p class="text-xs font-bold text-on-surface mt-0.5 tabular-nums">{formattedRate}/m</p>
        </div>
        <div class="rounded-xl bg-surface-container-high/70 px-1.5 py-2">
          <p class="text-[10px] text-on-surface-variant uppercase tracking-wider">1 Mala</p>
          <p class="text-xs font-bold text-on-surface mt-0.5 tabular-nums">{malaEtaText}</p>
        </div>
        <div class="relative rounded-xl bg-surface-container-high/70 px-1.5 py-2">
          <p class="text-[10px] text-on-surface-variant uppercase tracking-wider">Session</p>
          <p class="text-xs font-bold text-primary mt-0.5 tabular-nums">+{data.auto.sessionCount}</p>
          {#if data.auto.sessionCount > 0}
            <button
              type="button"
              onclick={resetAutoSession}
              title="Reset session counter"
              class="absolute -top-1 -right-1 size-4 rounded-full bg-surface-container-highest text-on-surface-variant flex items-center justify-center hover:text-on-surface"
            >
              <RestartIcon class="text-[10px]" />
            </button>
          {/if}
        </div>
      </div>
    </div>

    <!-- Interval Presets -->
    <div class="mb-3">
      <div class="flex items-center justify-between mb-2">
        <span class="text-xs font-medium text-on-surface-variant">Interval Speed</span>
        <span class="text-xs font-semibold text-primary tabular-nums">{intervalSec} sec / jap</span>
      </div>

      <div class="flex flex-wrap gap-1.5 mb-3">
        {#each presets as p}
          <button
            type="button"
            onclick={() => setAutoInterval(p)}
            class="px-2.5 py-1 rounded-full text-xs font-medium transition {Math.abs(intervalSec - p) < 0.01
              ? 'bg-primary text-on-primary shadow-sm'
              : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-highest'}"
          >
            {p}s
          </button>
        {/each}
      </div>

      <!-- Slider + Stepper -->
      <div class="flex items-center gap-2">
        <button
          type="button"
          onclick={() => stepInterval(-0.1)}
          aria-label="Faster by 0.1s"
          class="size-8 shrink-0 rounded-xl bg-surface-container flex items-center justify-center text-on-surface hover:bg-surface-container-highest active:scale-95 transition"
        >
          <RemoveIcon class="text-base" />
        </button>

        <input
          type="range"
          min="0.1"
          max="10"
          step="0.1"
          value={Math.min(10, intervalSec)}
          oninput={handleInputChange}
          aria-label="Interval slider"
          class="w-full accent-primary cursor-pointer h-1.5 rounded-lg bg-surface-container"
        />

        <button
          type="button"
          onclick={() => stepInterval(0.1)}
          aria-label="Slower by 0.1s"
          class="size-8 shrink-0 rounded-xl bg-surface-container flex items-center justify-center text-on-surface hover:bg-surface-container-highest active:scale-95 transition"
        >
          <AddIcon class="text-base" />
        </button>

        <div class="flex items-center rounded-xl bg-surface-container px-2 py-1 w-18 shrink-0">
          <input
            type="number"
            min="0.1"
            max="60"
            step="0.1"
            value={intervalSec}
            onchange={handleInputChange}
            aria-label="Custom interval seconds"
            class="w-full bg-transparent text-xs font-semibold text-on-surface text-center tabular-nums"
          />
          <span class="text-[10px] text-on-surface-variant">s</span>
        </div>
      </div>
    </div>

    <!-- Background sync notice + optional Wake Lock -->
    <div class="flex items-center justify-between gap-2 rounded-2xl bg-surface-container/70 px-3 py-2 mb-4 text-[11px] text-on-surface-variant">
      <div class="flex items-center gap-2">
        <DarkModeIcon class="text-sm text-primary shrink-0" />
        <span>Continues counting when screen is off or tab is unfocused.</span>
      </div>
      {#if runtime.wakeLockSupported}
        <button
          type="button"
          onclick={toggleWakeLock}
          title="Keep screen awake while viewing"
          class="shrink-0 flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium transition {runtime.wakeLockActive
            ? 'bg-primary-container text-on-primary-container'
            : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'}"
        >
          <ScreenLockIcon class="text-xs" />
          {runtime.wakeLockActive ? 'Awake' : 'Wake'}
        </button>
      {/if}
    </div>

    <!-- Main Action Button -->
    <button
      type="button"
      onclick={toggleAuto}
      class="w-full h-11 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] {data.auto.running
        ? 'bg-error-container text-on-error-container hover:brightness-110'
        : 'bg-primary text-on-primary hover:brightness-110'}"
    >
      {#if data.auto.running}
        <PauseIcon class="text-xl" />
        <span>Pause Auto-Jap</span>
      {:else}
        <PlayArrow class="text-xl" />
        <span>Start Auto-Jap</span>
      {/if}
    </button>
  </div>
{/if}
