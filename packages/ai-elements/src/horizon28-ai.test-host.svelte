<script lang="ts">
  import type { AIProviderTelemetry } from './ai-provider-context.js';
  import AIProvider from './components/AIProvider.svelte';
  import MemoryContextCard, {
    type MemoryContextSemanticSlot,
    type MemoryEntryItem,
  } from './components/MemoryContextCard.svelte';

  interface Props {
    locale?: 'zh-CN' | 'en-US';
    entries?: readonly MemoryEntryItem[];
    onSelectMemory?: (id: string, entry: MemoryEntryItem) => void;
    onTogglePin?: (id: string, nextPinned: boolean) => void;
    onForgetMemory?: (id: string) => void;
    onClearStale?: (staleIds: readonly string[]) => void;
    telemetry?: AIProviderTelemetry;
    slotClasses?: Partial<Readonly<Record<MemoryContextSemanticSlot, string>>>;
  }

  let {
    locale = 'zh-CN',
    entries = [
      {
        id: 'mem-1',
        key: 'workflows/tailwind_v4',
        summary: '始终基于 Tailwind CSS v4 单入口语义令牌开发组件，禁止裸色板与冗余 style 块。',
        scope: 'procedural',
        state: 'updated',
        confidence: 0.98,
        pinned: true,
        sourceLabel: 'PR #1051 · 2026-12-24',
      },
      {
        id: 'mem-2',
        key: 'profile/locale_pref',
        summary: '默认采用中文工程结论直出风格。',
        scope: 'profile',
        state: 'recalled',
        confidence: 0.94,
        pinned: false,
      },
      {
        id: 'mem-3',
        key: 'workspace/legacy_theme_shim',
        summary: '已废弃的旧版静态 CSS 兼容层缓存。',
        scope: 'workspace',
        state: 'stale',
        confidence: 0.62,
        pinned: false,
      },
    ],
    onSelectMemory,
    onTogglePin,
    onForgetMemory,
    onClearStale,
    telemetry,
    slotClasses,
  }: Props = $props();
</script>

<AIProvider
  {locale}
  {...(telemetry ? { telemetry } : {})}
  classNames={{
    MemoryContextCard: {
      root: 'provider-memory-root',
      items: 'provider-memory-items',
    },
  }}
>
  <MemoryContextCard
    sessionId="mem-session-2026-28"
    title="智能体长期记忆上下文"
    subtitle="当前轮次召回与更新的持久化规则"
    {entries}
    {...(onSelectMemory ? { onSelectMemory } : {})}
    {...(onTogglePin ? { onTogglePin } : {})}
    {...(onForgetMemory ? { onForgetMemory } : {})}
    {...(onClearStale ? { onClearStale } : {})}
    {...(slotClasses ? { classNames: slotClasses } : {})}
  />
</AIProvider>
