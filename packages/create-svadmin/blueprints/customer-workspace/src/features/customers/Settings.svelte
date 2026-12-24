<script lang="ts">
  import { ContentPageShell, Input, SettingsFieldRow, SettingsGroup } from '@svadmin/ui';
  import { brand, designPresets, type DesignPresetId } from '../../design.svelte';
  let { resourceName }: { resourceName: string } = $props();
  function choosePreset(value: string) {
    if (Object.hasOwn(designPresets, value)) brand.preset = value as DesignPresetId;
  }
</script>

<ContentPageShell title="工作区设置" pageId={resourceName} width="narrow">
  <SettingsGroup title="品牌">
    <SettingsFieldRow label="工作区名称">
      {#snippet control()}<Input aria-label="工作区名称" bind:value={brand.name} maxlength={40} />{/snippet}
    </SettingsFieldRow>
  </SettingsGroup>
  <SettingsGroup title="界面">
    <SettingsFieldRow label="设计预设">
      {#snippet control()}
        <select
          aria-label="设计预设"
          class="min-h-10 max-w-full rounded-md border border-border bg-background p-2 font-sans text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          value={brand.preset}
          onchange={event => choosePreset(event.currentTarget.value)}
        >
          {#each Object.entries(designPresets) as [id, preset] (id)}
            <option value={id}>{preset.label}</option>
          {/each}
        </select>
      {/snippet}
    </SettingsFieldRow>
  </SettingsGroup>
</ContentPageShell>
