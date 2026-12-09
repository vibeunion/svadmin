<script lang="ts">
  import { Plus, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';

  interface Props {
    kind: 'alert' | 'creator';
    position?: 'top' | 'bottom';
    alertMessage?: string | null;
    label?: string;
    onClearAlert?: () => void;
    onCreate?: () => void;
  }

  let { kind, position = 'bottom', alertMessage = null, label = '', onClearAlert, onCreate }: Props = $props();
  const i18n = useTranslation();
</script>

{#if kind === 'alert' && alertMessage}
  <div role="alert" data-editable-alert class="flex items-center justify-between gap-2 bg-warning/10 text-warning border-b border-warning/30 px-3 py-1.5 text-xs">
    <span>{alertMessage}</span>
    <button type="button" class="hover:opacity-75" aria-label={i18n.t('common.close')} onclick={onClearAlert}>
      <X class="h-3.5 w-3.5" />
    </button>
  </div>
{:else if kind === 'creator'}
  <div class={position === 'top' ? 'p-2 border-b border-border/40' : 'p-2 border-t border-border/40'}>
    <Button variant="outline" size="sm" class="w-full border-dashed" data-editable-creator data-creator-position={position} onclick={onCreate}>
      <Plus class="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </Button>
  </div>
{/if}
