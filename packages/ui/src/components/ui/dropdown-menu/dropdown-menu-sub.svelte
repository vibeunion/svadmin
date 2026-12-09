<script lang="ts">
  import { onDestroy, setContext, type Snippet } from 'svelte';

  let {
    open = $bindable(false),
    openDelay = 80,
    closeDelay = 120,
    children,
  }: {
    open?: boolean;
    openDelay?: number;
    closeDelay?: number;
    children?: Snippet;
  } = $props();

  let subEl = $state<HTMLDivElement | null>(null);
  let subContentEl = $state<HTMLElement | null>(null);
  let openTimer: ReturnType<typeof setTimeout> | null = null;
  let closeTimer: ReturnType<typeof setTimeout> | null = null;

  function clearTimers() {
    if (openTimer) { clearTimeout(openTimer); openTimer = null; }
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
  }

  function setOpen(next: boolean) {
    clearTimers();
    open = next;
  }

  function scheduleOpen() {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    if (open) return;
    if (openDelay <= 0) { open = true; return; }
    if (openTimer) clearTimeout(openTimer);
    openTimer = setTimeout(() => { openTimer = null; open = true; }, openDelay);
  }

  function scheduleClose() {
    if (openTimer) { clearTimeout(openTimer); openTimer = null; }
    if (!open) return;
    if (closeDelay <= 0) { open = false; return; }
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(() => { closeTimer = null; open = false; }, closeDelay);
  }

  setContext('svadmin-dropdown-sub', {
    get open() { return open; },
    setOpen,
    cancelClose: () => {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    },
    scheduleClose,
    getSubElement: () => subEl,
    getSubContent: () => subContentEl,
    setSubContent: (el: HTMLElement | null) => {
      subContentEl = el;
    },
  });

  onDestroy(clearTimers);
</script>

<div
  bind:this={subEl}
  role="none"
  class="relative"
  data-slot="dropdown-menu-sub"
  onmouseenter={scheduleOpen}
  onmouseleave={scheduleClose}
>
  {@render children?.()}
</div>
