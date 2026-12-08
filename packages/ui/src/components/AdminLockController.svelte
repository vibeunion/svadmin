<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import type { LockScreenUser } from './LockScreen.svelte';
  import { useSessionTimeout } from './useSessionTimeout.svelte.js';
  import { componentText } from './component-messages.js';
  import { Button } from './ui/button/index.js';

  interface Props {
    locked?: boolean;
    idleTimeoutMinutes?: number | undefined;
    warningSeconds?: number | undefined;
    user?: LockScreenUser | undefined;
    onUnlock?: ((password: string) => Promise<boolean> | boolean) | undefined;
    onLock?: (() => void) | undefined;
  }

  let {
    locked = $bindable(false),
    idleTimeoutMinutes = 0,
    warningSeconds = 60,
    user,
    onUnlock,
    onLock,
  }: Props = $props();

  const i18n = useTranslation();

  const session = useSessionTimeout({
    enabled: () => idleTimeoutMinutes > 0 && !locked,
    timeoutMinutes: () => (idleTimeoutMinutes > 0 ? idleTimeoutMinutes : 15),
    warningSeconds: () => warningSeconds,
    onTimeout: () => {
      locked = true;
      onLock?.();
    },
  });

  function handleExtend(): void {
    session.extend();
  }

  let lockScreenLoaded = $state(false);
  let lockScreenModulePromise: Promise<typeof import('./LockScreen.svelte')> | null = null;
  function getLockScreenModule(): Promise<typeof import('./LockScreen.svelte')> {
    lockScreenModulePromise ??= import('./LockScreen.svelte');
    return lockScreenModulePromise;
  }

  $effect(() => {
    if (locked && !lockScreenLoaded) {
      lockScreenLoaded = true;
    }
  });
</script>

{#if session.isWarning && !locked && idleTimeoutMinutes > 0}
  <div
    data-svadmin-lock-warning="true"
    role="status"
    aria-live="polite"
    class="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground shadow-lg"
  >
    <span>{componentText(i18n, i18n.locale, 'lock.warningNotice')}</span>
    <Button variant="outline" size="sm" onclick={handleExtend}>
      {componentText(i18n, i18n.locale, 'lock.extendSession')}
    </Button>
  </div>
{/if}

{#if locked || lockScreenLoaded}
  {#await getLockScreenModule() then lockScreenModule}
    <lockScreenModule.default
      bind:locked
      {...definedOptions({
        user,
        onUnlock,
        onLock,
      })}
    />
  {/await}
{/if}
