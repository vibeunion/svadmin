<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import Welcome from './components/Welcome.svelte';
  import Prompts, { type PromptsItem } from './components/Prompts.svelte';
  import type { AIProviderDirection, AIProviderLocale } from './ai-provider-context.js';

  interface Props {
    readonly locale?: AIProviderLocale;
    readonly dir?: AIProviderDirection;
    readonly classPrefix?: string;
    readonly items: readonly PromptsItem[];
    readonly onPromptSelect?: ((item: PromptsItem) => void) | undefined;
  }

  let {
    locale = 'zh-CN',
    dir = 'rtl',
    classPrefix = 'teamx',
    items,
    onPromptSelect,
  }: Props = $props();
</script>

<AIProvider
  {locale}
  {dir}
  {classPrefix}
  classNames={{
    Welcome: { root: 'provider-welcome-root', title: 'provider-welcome-title' },
    Prompts: { root: 'provider-prompts-root', item: 'provider-prompts-item' },
  }}
>
  <Welcome
    variant="filled"
    icon="✦"
    title="智能工作台"
    description="基于 Tailwind CSS 构建的结构化对话入口"
  >
    {#snippet extra()}
      <span data-testid="welcome-extra-badge">v2</span>
    {/snippet}
  </Welcome>

  <Prompts
    title="推荐提问"
    {items}
    wrap={true}
    onItemClick={({ data }) => onPromptSelect?.(data)}
  />
</AIProvider>
