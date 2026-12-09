<script>
import { browser } from '$app/environment';
import {
  data,
  runtime,
  saveData,
  getRequiredXp,
  getLevelCoinReward,
  triggerToast
} from '$lib/state.svelte.js';
import CircularProgress from '$lib/components/CircularProgress.svelte';
import Ripple from '$lib/components/Ripple.svelte';
import Button from '$lib/components/Button.svelte';
import Modal from '$lib/components/Modal.svelte';
import DataTableIcon from '~icons/material-symbols/data-table';
import CoinIcon from '~icons/material-symbols/monetization-on-outline-rounded';

let reqXp = $derived(getRequiredXp(data.level));
let nextCoinReward = $derived(getLevelCoinReward(data.level + 1, 'manual', runtime.now));
let totalMalas = $derived(Math.floor(data.count / 108));

let history = $derived.by(() => {
  if (!browser) return [];
  try {
    const daily = JSON.parse(localStorage.getItem('daily') ?? '{}');
    return Object.values(daily).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  } catch {
    return [];
  }
});

let comparison = $derived.by(() => {
  if (!history || history.length === 0) return null;
  const yesterdayCount = history[0]?.count;
  if (!yesterdayCount) return null;
  const difference = data.dailyCount - yesterdayCount;
  const percentChange = ((difference / yesterdayCount) * 100).toFixed(1);
  return {
    difference,
    percent: percentChange,
    isMore: difference >= 0
  };
});

let show = $state(false);
let logInput = $state({
  total: '',
  today: ''
});

function setCounts() {
  const addTotal = Math.max(0, Number(logInput.total) || 0);
  const addToday = Math.max(0, Number(logInput.today) || 0);
  if (addTotal > 0 || addToday > 0) {
    data.count += addTotal + addToday;
    data.dailyCount += addToday;
    saveData();
    triggerToast('Logged counts added');
  }
  logInput.total = '';
  logInput.today = '';
  show = false;
}

const compactFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  compactDisplay: 'short'
});
</script>

<Modal bind:show>
  <h1 class="text-2xl font-semibold mb-2 text-on-surface">Log Offline Counts</h1>
  <p class="text-xs text-on-surface-variant mb-3">
    Add counts from a physical mala or earlier session.
  </p>

  <div class="flex flex-col gap-2 mb-4">
    <input
      class="p-3 bg-surface-container rounded-2xl text-on-surface"
      bind:value={logInput.total}
      min="0"
      placeholder="Add to total jap"
      type="number"
    />
    <input
      class="p-3 bg-surface-container rounded-2xl text-on-surface"
      bind:value={logInput.today}
      min="0"
      placeholder="Add to today's jap"
      type="number"
    />
  </div>

  <div class="flex justify-end gap-2">
    <Button variant="text" class="px-4" onclick={() => (show = false)}>Cancel</Button>
    <Button class="px-5" onclick={setCounts}>Add</Button>
  </div>
</Modal>

<div class="mx-auto max-w-6xl p-4 md:p-6 pb-20">
  <header class="mb-8 flex items-center justify-between px-5 rounded-full bg-surface-container/60 py-2.5 md:mx-auto md:mb-10 md:w-fit md:gap-8 md:px-10">
    <p class="text-2xl font-black text-on-surface">Stats</p>
    <Button onclick={() => (show = !show)} variant="outline" aria-label="Log counts">
      <DataTableIcon class="text-xl" />
    </Button>
  </header>

  <div class="mb-6 grid grid-cols-2 p-1 gap-3 md:grid-cols-3 md:gap-4">
    <div class="rounded-[28px] bg-primary p-4 text-on-primary transition hover:opacity-95 md:p-6">
      <p class="text-sm font-semibold mb-4 md:text-base">Total Japs</p>
      <span class="text-4xl wrap-break-word font-bold py-1 tabular-nums">{compactFormatter.format(data.count)}</span>
      <p class="text-xs opacity-80 mt-2">📿 {totalMalas.toLocaleString()} Malas completed</p>
    </div>

    <div class="flex flex-col rounded-[28px] bg-primary-container p-4 text-on-primary-container md:p-6">
      <div class="flex items-center mb-4 justify-between">
        <p class="text-sm font-bold md:text-base">Today</p>
        {#if comparison}
          <p class="text-xs font-semibold md:text-sm {comparison.isMore ? 'text-emerald-300' : 'text-error'}">
            {comparison.isMore ? '↑ +' : '↓ '}{comparison.percent}%
          </p>
        {/if}
      </div>
      <div class="flex px-2 items-baseline justify-center gap-0.5">
        <span class="text-3xl font-medium md:text-5xl tabular-nums">{data.dailyCount.toLocaleString()}</span>
        <span class="text-xl font-light opacity-80 md:text-2xl tabular-nums">/{data.dailyGoal.toLocaleString()}</span>
      </div>
      {#if data.streak > 0}
        <p class="mt-2 text-center text-xs font-medium opacity-90">🔥 {data.streak} day streak (Best: {data.longestStreak})</p>
      {/if}
    </div>

    <div class="col-span-2 flex items-center gap-6 rounded-[28px] bg-surface-container-high p-4 shadow-sm transition hover:bg-surface-container-highest md:col-span-1 md:flex-col md:items-start md:justify-between md:p-5">
      <Ripple />
      <CircularProgress size={65} stroke={8} value={data.exp} max={reqXp} className="text-xl font-semibold">
        {data.level}
      </CircularProgress>
      <div class="flex flex-col gap-1 md:px-1">
        <p class="text-sm text-on-surface-variant md:text-base tabular-nums">{Math.floor(data.exp)} / {reqXp} XP</p>
        <p class="text-xs text-primary flex items-center gap-1">
          <CoinIcon class="text-sm text-amber-300" />
          Next Lv: +{nextCoinReward} coins
        </p>
      </div>
    </div>
  </div>

  <!-- Economy Stats Strip -->
  <div class="mb-8 grid grid-cols-2 sm:grid-cols-3 gap-3 px-1">
    <div class="rounded-2xl bg-surface-container-low p-4 border border-outline-variant/15">
      <p class="text-xs text-on-surface-variant">Current Balance</p>
      <p class="text-xl font-bold text-amber-300 mt-1 flex items-center gap-1.5 tabular-nums">
        <CoinIcon class="text-lg" />
        {data.coins.toLocaleString()}
      </p>
    </div>
    <div class="rounded-2xl bg-surface-container-low p-4 border border-outline-variant/15">
      <p class="text-xs text-on-surface-variant">Lifetime Coins Earned</p>
      <p class="text-xl font-bold text-on-surface mt-1 tabular-nums">{(data.totalCoinsEarned || 0).toLocaleString()}</p>
    </div>
    <div class="col-span-2 sm:col-span-1 rounded-2xl bg-surface-container-low p-4 border border-outline-variant/15">
      <p class="text-xs text-on-surface-variant">Milestones Reached</p>
      <p class="text-xl font-bold text-primary mt-1 tabular-nums">{data.claimedMilestones?.length || 0} / 12</p>
    </div>
  </div>

  <div>
    <p class="mb-4 ml-2 text-lg font-normal text-on-surface-variant">History</p>
    {#if history.length > 0}
      <div class="grid p-3 max-h-96 grid-cols-2 gap-3 overflow-y-auto bg-surface-container rounded-3xl sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {#each history as item}
          <div class="flex flex-col justify-center rounded-2xl hover:rounded-lg border shadow border-outline/10 bg-surface-container-high p-4 transition hover:bg-surface-container-highest">
            <Ripple />
            <div class="text-2xl font-bold opacity-90 md:text-3xl tabular-nums">{item.count.toLocaleString()}</div>
            <div class="mt-1 text-xs opacity-60 md:text-sm">{item.date.slice(0, 10)}</div>
          </div>
        {/each}
      </div>
    {:else}
      <div class="p-8 text-center rounded-3xl bg-surface-container-low">
        <p class="text-sm text-on-surface-variant/80">No daily history recorded yet</p>
      </div>
    {/if}
  </div>
</div>
