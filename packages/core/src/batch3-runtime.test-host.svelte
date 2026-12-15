<script lang="ts">
  import { untrack } from 'svelte';
  import { provideInitialState } from './initial-state.svelte.js';
  import { provideAccess, useAccess } from './access.svelte.js';
  import { provideModels, useModel } from './model.svelte.js';
  import { provideDictProvider, useDict } from './dict.svelte.js';

  interface Props {
    dictCalls?: number;
    onReady?: () => void;
  }

  let { dictCalls = $bindable(0), onReady }: Props = $props();

  const initialCtrl = provideInitialState(async () => ({ user: { role: 'admin', name: 'Ada' } }));
  const accessHolder = provideAccess((state) => ({
    canAdmin: (state as { user?: { role?: string } } | undefined)?.user?.role === 'admin',
    canDelete: false,
  }));
  const access = useAccess();

  let count = $state(1);
  provideModels({
    counter: () => ({
      get count() { return count; },
      inc() { count += 1; },
    }),
  });
  const counterModel = useModel<{ count: number; inc: () => void }>('counter');
  const doubled = useModel<{ count: number }, number>('counter', (m) => m.count * 2);

  provideDictProvider(async (code) => {
    dictCalls += 1;
    return [
      { label: `${code}:Open`, value: 'open', status: 'success' },
      { label: `${code}:Closed`, value: 'closed', status: 'error' },
    ];
  });
  const statusDict = useDict('order_status', { ttlMs: 60_000 });

  untrack(() => onReady?.());
</script>

<div data-testid="initial-loading">{initialCtrl.loading ? 'loading' : 'ready'}</div>
<div data-testid="access-admin">{String(access['canAdmin'])}:{String(accessHolder.current['canAdmin'])}</div>
<div data-testid="access-delete">{String(access['canDelete'])}</div>
<div data-testid="model-count">{counterModel.count}:{doubled}</div>
<button type="button" data-testid="model-inc" onclick={() => counterModel.inc()}>inc</button>
<div data-testid="dict-items">{statusDict.items.map((i) => `${i.value}=${i.label}`).join(',')}</div>
<div data-testid="dict-enum">{typeof statusDict.valueEnum['open'] === 'object' ? statusDict.valueEnum['open'].text : (statusDict.valueEnum['open'] ?? '')}</div>
