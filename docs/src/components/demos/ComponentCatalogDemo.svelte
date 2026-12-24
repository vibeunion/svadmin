<script lang="ts">
  import {
    Button,
    COMPONENT_TOKEN_REGISTRY,
    ConfigProvider,
    EmptyState,
    FileUpload,
    Input,
    Result,
    SegmentedControl,
    Tabs,
    type ComponentTokenGroup,
  } from '@svadmin/ui/primitives';
  import { QueryFilter, ProFormText } from '@svadmin/ui/pro';
  import { buildInteractiveComponentDocPayload } from '@svadmin/ui/doc-catalog';
  import {
    SUPPORTED_COMPONENT_LOCALES,
    resolveLocaleDirection,
    type SupportedComponentLocale,
  } from '@svadmin/ui/locales';

  interface Props {
    locale?: 'en' | 'zh-CN';
  }

  let { locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  type DemoTab = 'Button' | 'Input' | 'QueryFilter' | 'Tabs' | 'EmptyState' | 'Upload';
  let active = $state<DemoTab>('Button');
  let activeLineTab = $state('overview');
  let qfLayout = $state<'inline' | 'vertical-split'>('vertical-split');
  let emptyKind = $state<'default' | 'search' | 'simple'>('default');
  let previewLocale = $state<SupportedComponentLocale>(locale === 'zh-CN' ? 'zh-CN' : 'en-US');
  let showAiContext = $state(false);
  let copiedAiPrompt = $state(false);

  const previewDir = $derived(resolveLocaleDirection(previewLocale));

  const tabOptions: Array<{ value: DemoTab; label: string }> = [
    { value: 'Button', label: 'Button' },
    { value: 'Input', label: 'Input' },
    { value: 'QueryFilter', label: 'QueryFilter' },
    { value: 'Tabs', label: 'Tabs' },
    { value: 'EmptyState', label: 'Empty & Result' },
    { value: 'Upload', label: 'Upload' },
  ];

  const tokenGroupMap: Record<DemoTab, ComponentTokenGroup | null> = {
    Button: 'Button',
    Input: 'Input',
    QueryFilter: 'Form',
    Tabs: 'Tabs',
    EmptyState: null,
    Upload: 'Upload',
  };

  const docCatalogMap: Record<DemoTab, string> = {
    Button: 'Button',
    Input: 'Input',
    QueryFilter: 'ProForm',
    Tabs: 'Tabs',
    EmptyState: 'Card',
    Upload: 'Upload',
  };

  const activeTokens = $derived.by(() => {
    const group = tokenGroupMap[active];
    return group ? COMPONENT_TOKEN_REGISTRY.filter((entry) => entry.component === group) : [];
  });

  const activeDocPayload = $derived(buildInteractiveComponentDocPayload(docCatalogMap[active]));

  async function copyAiPrompt(): Promise<void> {
    if (!activeDocPayload || typeof navigator === 'undefined' || !navigator.clipboard) return;
    await navigator.clipboard.writeText(activeDocPayload.aiContextPrompt);
    copiedAiPrompt = true;
    setTimeout(() => {
      copiedAiPrompt = false;
    }, 1500);
  }
</script>

<div
  class="not-content layout-clean-flat my-5 grid gap-4 rounded-lg border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg-nav,var(--sl-color-bg))] p-4"
  data-sv-demo="component-catalog"
>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h4 class="m-0 text-[0.95rem] font-semibold">
      {isZh ? '逐组件交互演练、16 语种切换与 AI 上下文卡片' : 'Interactive Workbench, 16-Locale Switcher & AI Context Card'}
    </h4>
    <div class="flex flex-wrap items-center gap-2">
      <SegmentedControl options={tabOptions} bind:value={active} size="small" ariaLabel="Select component demo" />
      <label class="inline-flex items-center gap-1.5 text-[0.78rem]">
        <span>{isZh ? '语言' : 'Locale'}:</span>
        <select
          class="rounded-[0.35rem] border border-border bg-background px-2 py-1 text-[0.78rem] text-foreground"
          bind:value={previewLocale}
          aria-label={isZh ? '切换组件语言包' : 'Switch component locale'}
        >
          {#each SUPPORTED_COMPONENT_LOCALES as code (code)}
            <option value={code}>{code}</option>
          {/each}
        </select>
      </label>
      <Button size="sm" variant={showAiContext ? 'default' : 'outline'} onclick={() => { showAiContext = !showAiContext; }}>
        {isZh ? 'AI 上下文卡片' : 'AI Context Card'}
      </Button>
    </div>
  </div>

  <div dir={previewDir}>
    <ConfigProvider locale={previewLocale} direction={previewDir}>
      <div class="rounded-[var(--radius)] border border-border bg-background p-4">
        {#if active === 'Button'}
          <div class="flex flex-wrap items-center gap-3">
            <Button>{isZh ? '主按钮' : 'Primary'}</Button>
            <Button variant="secondary">{isZh ? '次按钮' : 'Secondary'}</Button>
            <Button variant="outline">{isZh ? '线框按钮' : 'Outline'}</Button>
            <Button variant="dashed">{isZh ? '虚线按钮' : 'Dashed'}</Button>
            <Button variant="text">{isZh ? '文本按钮' : 'Text'}</Button>
            <Button status="danger">{isZh ? '危险操作' : 'Danger'}</Button>
          </div>
        {:else if active === 'Input'}
          <div class="grid gap-3">
            <Input placeholder={isZh ? '默认灰底填充输入框（聚焦后转白底主色框）' : 'Default filled input (white + primary ring on focus)'} allowClear />
            <Input variant="outlined" placeholder={isZh ? '显式 outlined 描边变体' : 'Explicit outlined variant'} />
            <Input status="error" value={isZh ? '校验错误态' : 'Validation error state'} />
          </div>
        {:else if active === 'QueryFilter'}
          <div class="grid gap-3">
            <SegmentedControl
              options={[
                { value: 'vertical-split' as const, label: isZh ? '竖向分割右侧堆叠' : 'Vertical Split' },
                { value: 'inline' as const, label: isZh ? '行内尾随按钮' : 'Inline Trailing' },
              ]}
              bind:value={qfLayout}
              size="small"
              ariaLabel="QueryFilter action layout"
            />
            <QueryFilter cols={3} actionsLayout={qfLayout}>
              <ProFormText name="code" label={isZh ? '编号' : 'Code'} placeholder="ORD-2026" />
              <ProFormText name="name" label={isZh ? '名称' : 'Name'} placeholder={isZh ? '输入关键字' : 'Keyword'} />
              <ProFormText name="owner" label={isZh ? '负责人' : 'Owner'} placeholder="Jordan" />
            </QueryFilter>
          </div>
        {:else if active === 'Tabs'}
          <Tabs.Root bind:value={activeLineTab} variant="line">
            <Tabs.List variant="line">
              <Tabs.Trigger value="overview">{isZh ? '概览指标' : 'Overview'}</Tabs.Trigger>
              <Tabs.Trigger value="activity">{isZh ? '变更日志' : 'Activity'}</Tabs.Trigger>
              <Tabs.Trigger value="permissions">{isZh ? '权限矩阵' : 'Permissions'}</Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="overview"><p class="mt-3 mb-0 text-sm text-muted-foreground">{isZh ? '线性页签内置 GPU 滑动指示条（ink-bar）。' : 'Line tabs animate a GPU sliding ink-bar across active triggers.'}</p></Tabs.Content>
            <Tabs.Content value="activity"><p class="mt-3 mb-0 text-sm text-muted-foreground">{isZh ? '支持水平与垂直方向自适应重测。' : 'Automatically re-measures on resize and orientation changes.'}</p></Tabs.Content>
            <Tabs.Content value="permissions"><p class="mt-3 mb-0 text-sm text-muted-foreground">{isZh ? '可通过 ConfigProvider.themeConfig.components.Tabs 定制全部颜色。' : 'Customize colors via ConfigProvider.themeConfig.components.Tabs.'}</p></Tabs.Content>
          </Tabs.Root>
        {:else if active === 'EmptyState'}
          <div class="grid gap-3">
            <SegmentedControl
              options={[
                { value: 'default' as const, label: isZh ? '默认空态插画' : 'Default' },
                { value: 'search' as const, label: isZh ? '筛选无结果' : 'Search' },
                { value: 'simple' as const, label: isZh ? '极简图标' : 'Simple' },
              ]}
              bind:value={emptyKind}
              size="small"
              ariaLabel="EmptyState illustration"
            />
            <div class="grid grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] items-center gap-4">
              <EmptyState illustration={emptyKind} />
              <Result status="404" />
            </div>
          </div>
        {:else}
          <div class="flex flex-wrap items-center gap-3">
            <FileUpload listType="picture-circle" maxFiles={1} />
            <FileUpload listType="picture-card" maxFiles={3} />
          </div>
        {/if}
      </div>
    </ConfigProvider>
  </div>

  {#if showAiContext && activeDocPayload}
    <div class="grid gap-2 rounded-[var(--radius)] border border-border bg-background p-3">
      <div class="flex flex-wrap items-center justify-between gap-2 text-[0.82rem]">
        <strong>{activeDocPayload.displayName} — AI Context Prompt & Svelte 5 Starter</strong>
        <Button size="sm" variant="secondary" onclick={copyAiPrompt}>
          {copiedAiPrompt ? (isZh ? '已复制提示词' : 'Copied Prompt') : (isZh ? '一键复制 AI 提示词' : 'Copy AI Prompt')}
        </Button>
      </div>
      <pre class="m-0 max-h-56 overflow-auto rounded-[0.35rem] bg-card p-2.5 text-[0.74rem] leading-[1.45] whitespace-pre-wrap text-foreground">{activeDocPayload.aiContextPrompt}</pre>
    </div>
  {/if}

  {#if activeTokens.length > 0}
    <div class="overflow-x-auto">
      <table class="w-full border-collapse text-[0.8rem]">
        <thead>
          <tr>
            <th class="border-b border-[var(--sl-color-hairline)] px-2.5 py-2 text-start">Token</th>
            <th class="border-b border-[var(--sl-color-hairline)] px-2.5 py-2 text-start">CSS Variable</th>
            <th class="border-b border-[var(--sl-color-hairline)] px-2.5 py-2 text-start">{isZh ? '说明' : 'Description'}</th>
          </tr>
        </thead>
        <tbody>
          {#each activeTokens as entry (entry.cssVar)}
            <tr>
              <td class="border-b border-[var(--sl-color-hairline)] px-2.5 py-2 text-start"><code>{entry.token}</code></td>
              <td class="border-b border-[var(--sl-color-hairline)] px-2.5 py-2 text-start"><code>{entry.cssVar}</code></td>
              <td class="border-b border-[var(--sl-color-hairline)] px-2.5 py-2 text-start">{isZh ? entry.descriptionZh : entry.description}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>
