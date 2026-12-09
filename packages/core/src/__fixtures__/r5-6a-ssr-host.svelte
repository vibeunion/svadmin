<script lang="ts">
  import { untrack } from 'svelte';
  import { provideThemeScope, getTheme, getColorTheme } from '../theme.svelte.js';
  import { provideRequestCache, getCache, setCache } from '../useRequest-cache.js';
  import { provideModels, useModelValue } from '../model.svelte.js';
  import { provideAccess, useAccess, canAccess } from '../access.svelte.js';

  interface Props {
    themeMode?: 'light' | 'dark';
    colorTheme?: string;
    cacheKey?: string;
    cacheVal?: string;
    initialCount?: number;
    initialFlag?: boolean;
  }

  let {
    themeMode = 'light',
    colorTheme = 'blue',
    cacheKey = 'k',
    cacheVal = 'v',
    initialCount = 0,
    initialFlag = false,
  }: Props = $props();

  untrack(() => {
    provideThemeScope({ defaultTheme: themeMode, themeConfig: { colorPreset: colorTheme } });
    provideRequestCache();
    setCache(cacheKey, cacheVal);

    provideModels({
      metrics: () => ({ count: initialCount, enabled: initialFlag, label: '' }),
    });
  });
  const zeroBox = useModelValue<{ count: number }, number>('metrics', (m) => m.count);
  const falseBox = useModelValue<{ enabled: boolean }, boolean>('metrics', (m) => m.enabled);
  const emptyBox = useModelValue<{ label: string }, string>('metrics', (m) => m.label);

  provideAccess({
    canEdit: true,
    canDeleteRow: (params) => params?.['owner'] === 'alice',
  });
  const acc = useAccess();
</script>

<div data-testid="ssr-theme">{getTheme()}:{getColorTheme()}</div>
<div data-testid="ssr-cache">{getCache<string>('req-a')?.data ?? 'none'}|{getCache<string>('req-b')?.data ?? 'none'}</div>
<div data-testid="falsy-primitives">{String(zeroBox.current)}|{String(Boolean(zeroBox.current))}|{String(falseBox.current)}|{String(Boolean(falseBox.current))}|{String(emptyBox.value === '')}</div>
<div data-testid="access-pred">{String(canAccess(acc, 'canEdit'))}|{String(canAccess(acc, 'canDeleteRow', { owner: 'alice' }))}|{String(canAccess(acc, 'canDeleteRow', { owner: 'bob' }))}</div>
