<script lang="ts">
  import { EDITOR_POPOVER_SURFACE_CLASS, EDITOR_TOOLBAR_BTN_CLASS } from './ToolbarButton.svelte';

  let { onselect, onclose }: {
    onselect: (color: string) => void;
    onclose?: () => void;
  } = $props();

  const colors = [
    '#000000', '#434343', '#666666', '#999999',
    '#b7b7b7', '#cccccc', '#d9d9d9', '#ffffff',
    '#e06666', '#f6b26b', '#ffd966', '#93c47d',
    '#76a5af', '#6fa8dc', '#8e7cc3', '#c27ba0',
    '#cc0000', '#e69138', '#f1c232', '#6aa84f',
    '#45818e', '#3d85c6', '#674ea7', '#a64d79',
    '#ff0000', '#ff9900', '#ffff00', '#00ff00',
    '#00ffff', '#0000ff', '#9900ff', '#ff00ff',
    '#7f0000', '#783f04', '#7f6000', '#274e13',
    '#0c343d', '#073763', '#20124d', '#4c1130',
  ];

  let popover: HTMLDivElement | undefined = $state();

  function handleClickOutside(e: MouseEvent) {
    if (popover && !popover.contains(e.target as Node)) {
      onclose?.();
    }
  }

  $effect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  });
</script>

<div class={EDITOR_POPOVER_SURFACE_CLASS} bind:this={popover}>
  <div class="svadmin-color-grid grid grid-cols-8 gap-[3px]">
    {#each colors as color, _i (_i)}
      <button
        type="button"
        class="svadmin-color-swatch h-6 w-6 cursor-pointer rounded border border-border transition-[transform,box-shadow] duration-150 ease-out hover:z-[1] hover:scale-120 hover:shadow-[0_0_0_2px_var(--editor-primary,var(--primary))] motion-reduce:transition-none motion-reduce:hover:scale-100"
        style="background-color: {color}"
        title={color}
        onclick={() => onselect(color)}
        aria-label="Color {color}"
      ></button>
    {/each}
  </div>
  <div class="svadmin-color-picker-footer mt-1.5 flex items-center gap-1">
    <input
      type="color"
      class="svadmin-color-native-input h-7 w-7 cursor-pointer rounded border-0 p-0"
      oninput={(e) => onselect((e.target as HTMLInputElement).value)}
      aria-label="Custom color"
    />
    <button
      type="button"
      class="{EDITOR_TOOLBAR_BTN_CLASS} svadmin-toolbar-btn--compact w-auto gap-1 px-2 text-[11px]"
      title="Remove color"
      onclick={() => onselect('')}
    >
      Reset
    </button>
  </div>
</div>
