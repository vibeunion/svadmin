<script lang="ts">
  import type { Snippet } from 'svelte';
  import { captureAdminContext } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { componentText } from '../component-messages.js';
  import ResultTemplate from './ResultTemplate.svelte';
  import { Button } from '../ui/button/index.js';

  interface Props {
    status: 403 | 404 | 500;
    title?: string;
    subtitle?: string;
    actions?: Snippet;
    homeLabel?: string;
    backLabel?: string;
    onHome?: () => void;
    onBack?: () => void;
    pageId?: string;
  }

  let {
    status,
    title,
    subtitle,
    actions,
    homeLabel,
    backLabel,
    onHome,
    onBack,
    pageId = 'exception',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const adminContext = (() => {
    try { return captureAdminContext(); } catch { return undefined; }
  })();

  const defaultKeys: Record<403 | 404 | 500, { title: 'exception.403.title' | 'exception.404.title' | 'exception.500.title'; subtitle: 'exception.403.subtitle' | 'exception.404.subtitle' | 'exception.500.subtitle' }> = {
    403: { title: 'exception.403.title', subtitle: 'exception.403.subtitle' },
    404: { title: 'exception.404.title', subtitle: 'exception.404.subtitle' },
    500: { title: 'exception.500.title', subtitle: 'exception.500.subtitle' },
  };
  const copy = $derived({
    title: componentText(i18n, i18n.locale, defaultKeys[status].title),
    subtitle: componentText(i18n, i18n.locale, defaultKeys[status].subtitle),
  });

  function handleHome(): void {
    if (onHome) onHome();
    else if (adminContext) void adminContext.navigate('/');
  }

  function handleBack(): void {
    if (onBack) onBack();
    else if (typeof window !== 'undefined') window.history.back();
  }
</script>

{#snippet defaultActions()}
  <Button type="button" onclick={handleHome}>{homeLabel ?? (isZh ? '返回首页' : 'Back home')}</Button>
  <Button type="button" variant="outline" onclick={handleBack}>{backLabel ?? (isZh ? '返回上一页' : 'Go back')}</Button>
{/snippet}

<ResultTemplate
  status={String(status) as '403' | '404' | '500'}
  title={title ?? copy.title}
  subtitle={subtitle ?? copy.subtitle}
  actions={actions ?? defaultActions}
  {pageId}
/>
