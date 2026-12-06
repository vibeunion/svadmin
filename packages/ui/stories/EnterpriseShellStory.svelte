<script lang="ts">
  import LockScreen from '../src/components/LockScreen.svelte';
  import ThemeSettingsDrawer from '../src/components/ThemeSettingsDrawer.svelte';
  import Button from '../src/components/ui/button/button.svelte';

  type StoryKind = 'lock-screen' | 'theme-settings';

  let { kind, theme = 'light' }: { kind: StoryKind; theme?: 'light' | 'dark' } = $props();
  let locked = $state(false);
  let drawerOpen = $state(false);
</script>

<div class="p-6 bg-background text-foreground space-y-4" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'lock-screen'}
    <div class="flex items-center gap-3">
      <Button type="button" size="sm" onclick={() => { locked = true; }}>
        Lock Workspace
      </Button>
      <span class="text-xs text-muted-foreground">Status: {locked ? 'Locked' : 'Unlocked'}</span>
    </div>
    <LockScreen
      bind:locked
      user={{ name: 'Operator', role: 'Admin' }}
      onUnlock={async (pwd) => pwd.trim().length > 0}
    />
  {:else}
    <ThemeSettingsDrawer bind:open={drawerOpen} />
  {/if}
</div>
