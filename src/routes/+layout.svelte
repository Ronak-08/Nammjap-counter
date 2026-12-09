<script>
import '../app.css';
import { onMount } from 'svelte';
import { initApp, toastState } from '$lib/state.svelte.js';
import Tabbar from '$lib/components/Tabbar.svelte';
import Toast from '$lib/components/Toast.svelte';

let { children } = $props();

onMount(() => {
  const cleanup = initApp();
  return cleanup;
});
</script>

<Toast time={2600} bind:show={toastState.show} content={toastState.content} />

<div class="h-dvh flex md:flex-row-reverse flex-col">
  <main class="flex-1 bg-bg text-on-bg overflow-y-auto">
    {@render children()}
  </main>
  <Tabbar />
</div>
