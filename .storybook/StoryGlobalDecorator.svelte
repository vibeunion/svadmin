<script lang="ts">
  import type { Snippet } from 'svelte';
  import ConfigProvider from '../packages/ui/src/components/ConfigProvider.svelte';

  interface Props {
    theme?: 'light' | 'dark' | 'dark-sider';
    dir?: 'ltr' | 'rtl';
    locale?: string;
    density?: 'compact' | 'default' | 'comfortable';
    children?: Snippet;
  }

  let {
    theme = 'light',
    dir = 'ltr',
    locale = 'en',
    density = 'default',
    children,
  }: Props = $props();

  const resolvedTheme = $derived<'light' | 'dark'>(theme === 'dark' ? 'dark' : 'light');
  const navTheme = $derived(theme === 'dark-sider' ? 'dark-sider' : resolvedTheme);

  $effect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const isDark = resolvedTheme === 'dark';
    root.classList.toggle('dark', isDark);
    root.classList.toggle('light', !isDark);
    root.classList.toggle('svadmin-theme-dark', isDark);
    root.classList.toggle('svadmin-theme-light', !isDark);
    root.dataset['colorScheme'] = resolvedTheme;
    root.dataset['theme'] = resolvedTheme;
    root.dataset['navTheme'] = navTheme;
    root.dataset['density'] = density;
    root.dir = dir;
    root.lang = locale;
    root.style.colorScheme = resolvedTheme;
  });
</script>

<ConfigProvider theme={resolvedTheme} direction={dir} {locale} {density}>
  <div
    class="min-h-[120px] bg-background text-foreground p-2 transition-colors"
    class:dark={resolvedTheme === 'dark'}
    data-color-scheme={resolvedTheme}
    data-nav-theme={navTheme}
    data-density={density}
    {dir}
    lang={locale}
  >
    {@render children?.()}
  </div>
</ConfigProvider>
