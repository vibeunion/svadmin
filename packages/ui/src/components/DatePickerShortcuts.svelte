<script lang="ts">
  import { Button } from './ui/button/index.js';
  import { resolveDatePresetValue, type DatePreset } from './date-picker-utils.js';

  interface Props {
    presets: DatePreset[];
    position: 'left' | 'right' | 'bottom';
    onSelect: (preset: DatePreset) => void;
    onPreview: (iso: string | null) => void;
    class?: string | undefined;
    style?: string | undefined;
  }

  let { presets, position, onSelect, onPreview, class: className, style }: Props = $props();

  function previewPreset(preset: DatePreset): void {
    onPreview(resolveDatePresetValue(preset));
  }

  function clearPreview(): void {
    onPreview(null);
  }

  function selectPreset(preset: DatePreset): void {
    onPreview(null);
    onSelect(preset);
  }
</script>

{#if position === 'bottom'}
  <div class={className} {style}>
    {#each presets as preset, index (index)}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        data-date-preset={index}
        onmouseenter={() => previewPreset(preset)}
        onpointerenter={() => previewPreset(preset)}
        onmouseleave={clearPreview}
        onpointerleave={clearPreview}
        onfocus={() => previewPreset(preset)}
        onblur={clearPreview}
        onclick={() => selectPreset(preset)}
      >{preset.label}</Button>
    {/each}
  </div>
{:else}
  <aside
    class={className}
    {style}
    data-shortcuts-position={position}
  >
    {#each presets as preset, index (index)}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        class="justify-start text-xs"
        data-date-preset={index}
        onmouseenter={() => previewPreset(preset)}
        onpointerenter={() => previewPreset(preset)}
        onmouseleave={clearPreview}
        onpointerleave={clearPreview}
        onfocus={() => previewPreset(preset)}
        onblur={clearPreview}
        onclick={() => selectPreset(preset)}
      >{preset.label}</Button>
    {/each}
  </aside>
{/if}
