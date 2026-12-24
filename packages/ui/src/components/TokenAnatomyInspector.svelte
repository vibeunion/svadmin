<script lang="ts">
  import { untrack } from 'svelte';
  import { COMPONENT_TOKEN_REGISTRY, type ComponentTokenGroup } from '../component-tokens.js';
  import {
    auditDualModeTokenContrast,
    buildInlineTokenStyleString,
    filterComponentTokenSpecs,
    generateConfigProviderThemeCode,
    generateThemeCssCode,
    generateTokenInspectorDtcgCode,
    inspectDomElementAnatomy,
    listComponentTokenGroups,
    type InspectedDomAnatomy,
    type TokenOverrideMap,
  } from '../token-anatomy-inspector.js';
  import { Button } from './ui/button/index.js';
  import { Badge } from './ui/badge/index.js';
  import { Input } from './ui/input/index.js';
  import { Alert } from './ui/alert/index.js';
  import Tag from './Tag.svelte';
  import { DEFAULT_THEME_STUDIO_SEED } from './theme-studio-presets.js';

  export interface TokenAnatomyInspectorProps {
    readonly initialOverrides?: TokenOverrideMap;
    readonly locale?: 'en' | 'zh';
    readonly maxVisibleTokens?: number;
    readonly onchange?: (overrides: TokenOverrideMap) => void;
  }

  let {
    initialOverrides = {},
    locale = 'zh',
    maxVisibleTokens = 48,
    onchange,
  }: TokenAnatomyInspectorProps = $props();

  const isZh = $derived(locale === 'zh');
  const groups = listComponentTokenGroups();

  let selectedGroup = $state<ComponentTokenGroup | 'ALL'>('ALL');
  let searchQuery = $state('');
  let exportFormat = $state<'svelte' | 'css' | 'dtcg'>('svelte');
  let inspectEnabled = $state(true);
  let overrides = $state<Record<string, Record<string, string>>>(
    untrack(() => {
      const copy: Record<string, Record<string, string>> = {};
      for (const [comp, map] of Object.entries(initialOverrides)) {
        copy[comp] = { ...map };
      }
      return copy;
    }),
  );
  let brandSeedColor = $state(DEFAULT_THEME_STUDIO_SEED);
  let inspected = $state<InspectedDomAnatomy | null>(null);
  let copiedFeedback = $state(false);
  const dualAudit = $derived(auditDualModeTokenContrast({ brandColor: brandSeedColor, overrides }));

  const filteredSpecs = $derived(
    filterComponentTokenSpecs({ group: selectedGroup, query: searchQuery }),
  );
  const visibleSpecs = $derived(filteredSpecs.slice(0, maxVisibleTokens));

  const overrideCount = $derived.by(() => {
    let total = 0;
    for (const map of Object.values(overrides)) {
      for (const val of Object.values(map)) {
        if (val.trim().length > 0) total += 1;
      }
    }
    return total;
  });

  const livePreviewStyle = $derived(buildInlineTokenStyleString(overrides));

  const exportedCode = $derived.by(() => {
    if (exportFormat === 'css') return generateThemeCssCode(overrides);
    if (exportFormat === 'dtcg') return generateTokenInspectorDtcgCode(overrides);
    return generateConfigProviderThemeCode(overrides);
  });

  function setTokenValue(comp: ComponentTokenGroup, token: string, nextVal: string): void {
    const compMap = { ...(overrides[comp] ?? {}) };
    if (nextVal.trim() === '') {
      const cleaned: Record<string, string> = {};
      for (const [k, v] of Object.entries(compMap)) {
        if (k !== token) cleaned[k] = v;
      }
      overrides = { ...overrides, [comp]: cleaned };
    } else {
      compMap[token] = nextVal;
      overrides = { ...overrides, [comp]: compMap };
    }
    onchange?.(overrides);
  }

  function resetAllOverrides(): void {
    overrides = {};
    onchange?.({});
  }

  function handleSandboxPointerOver(event: MouseEvent): void {
    if (!inspectEnabled) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    inspected = inspectDomElementAnatomy(target);
  }

  async function copyExportCode(): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(exportedCode).catch(() => {});
    }
    copiedFeedback = true;
    setTimeout(() => {
      copiedFeedback = false;
    }, 1500);
  }
</script>

<section class="svadmin-token-inspector flex flex-col gap-4 rounded-xl border border-border bg-card p-4 text-foreground" data-svadmin-component="TokenAnatomyInspector" data-testid="token-anatomy-inspector">
  <header class="svadmin-token-inspector__header flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
    <div>
      <h3 class="svadmin-token-inspector__title m-0 text-base font-semibold">
        {isZh ? '实时组件令牌与 DOM 语义槽位检查器' : 'Live Component Token & DOM Anatomy Inspector'}
      </h3>
      <p class="svadmin-token-inspector__subtitle mt-1 mb-0 text-xs text-muted-foreground">
        {isZh
          ? `${groups.length} 个组件组 · ${COMPONENT_TOKEN_REGISTRY.length} 项语义令牌 · 已定制 ${overrideCount} 项`
          : `${groups.length} groups · ${COMPONENT_TOKEN_REGISTRY.length} tokens · ${overrideCount} active overrides`}
      </p>
    </div>
    <div class="svadmin-token-inspector__toolbar flex items-center gap-3">
      <label class="svadmin-token-inspector__toggle inline-flex cursor-pointer items-center gap-1.5 text-xs">
        <input type="checkbox" bind:checked={inspectEnabled} data-testid="token-inspector-hover-toggle" />
        <span>{isZh ? '悬停检查 DOM 槽位与对比度' : 'Hover DOM Anatomy & Contrast'}</span>
      </label>
      {#if overrideCount > 0}
        <button type="button" class="svadmin-token-inspector__btn h-[1.875rem] cursor-pointer rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground" data-testid="token-inspector-reset" onclick={resetAllOverrides}>
          {isZh ? '重置全部' : 'Reset All'}
        </button>
      {/if}
    </div>
  </header>

  <div class="svadmin-token-inspector__grid grid grid-cols-[repeat(auto-fit,minmax(20rem,1fr))] gap-4">
    <!-- Left column: component token editor across 47 groups -->
    <div class="svadmin-token-inspector__panel flex min-w-0 flex-col gap-3">
      <div class="svadmin-token-inspector__filters flex gap-2">
        <select
          class="svadmin-token-inspector__select h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground"
          aria-label={isZh ? '筛选组件分组' : 'Filter component group'}
          data-testid="token-inspector-group-select"
          bind:value={selectedGroup}
        >
          <option value="ALL">{isZh ? `全部分组 (${groups.length})` : `All Groups (${groups.length})`}</option>
          {#each groups as grp (grp)}
            <option value={grp}>{grp}</option>
          {/each}
        </select>
        <input
          type="search"
          class="svadmin-token-inspector__search h-8 min-w-0 flex-1 rounded-md border border-border bg-background px-2 text-xs text-foreground"
          placeholder={isZh ? '搜索令牌名 / CSS 变量…' : 'Search token or CSS var…'}
          aria-label={isZh ? '搜索组件令牌' : 'Search component tokens'}
          data-testid="token-inspector-search"
          bind:value={searchQuery}
        />
      </div>

      <div class="svadmin-token-inspector__list flex max-h-96 flex-col gap-1.5 overflow-y-auto pe-1" role="list">
        {#each visibleSpecs as spec (`${spec.component}.${spec.token}`)}
          {@const currentVal = overrides[spec.component]?.[spec.token] ?? ''}
          <div class="svadmin-token-inspector__row flex items-center justify-between gap-2 rounded-lg border border-border bg-background p-2" role="listitem" data-token-var={spec.cssVar}>
            <div class="svadmin-token-inspector__meta flex min-w-0 flex-1 flex-col gap-0.5">
              <div class="svadmin-token-inspector__key flex flex-wrap items-center gap-1.5 text-xs [&_code]:text-[0.6875rem] [&_code]:text-muted-foreground">
                <strong>{spec.component}.{spec.token}</strong>
                <code>{spec.cssVar}</code>
              </div>
              <span class="svadmin-token-inspector__desc text-[0.6875rem] text-muted-foreground">
                {isZh ? spec.descriptionZh : spec.description}
              </span>
            </div>
            <input
              type="text"
              class="svadmin-token-inspector__input h-8 w-38 shrink-0 rounded-md border border-border bg-background px-2 text-xs text-foreground"
              aria-label={`${spec.component}.${spec.token}`}
              placeholder={spec.fallback}
              value={currentVal}
              oninput={(e) => setTokenValue(spec.component, spec.token, (e.currentTarget as HTMLInputElement).value)}
            />
          </div>
        {/each}
      </div>
    </div>

    <!-- Right column: live sandbox preview, DOM anatomy/contrast diagnostics, and three-format export -->
    <div class="svadmin-token-inspector__right flex min-w-0 flex-col gap-3">
      <!-- svelte-ignore a11y_mouse_events_have_key_events -->
      <div
        class="svadmin-token-inspector__sandbox flex flex-col gap-3 rounded-[0.625rem] border border-dashed border-border bg-background p-3.5"
        style={livePreviewStyle}
        role="region"
        aria-label={isZh ? '实时组件预览沙盒' : 'Live component preview sandbox'}
        data-testid="token-inspector-sandbox"
        onmouseover={handleSandboxPointerOver}
      >
        <div class="svadmin-token-inspector__sandbox-head text-xs text-muted-foreground">
          <span>{isZh ? '实时预览沙盒（移动鼠标悬停任意元素查看槽位解剖与 WCAG 对比度）' : 'Live Preview Sandbox (Hover elements to inspect slots & WCAG contrast)'}</span>
        </div>
        <div class="svadmin-token-inspector__sandbox-items flex flex-wrap items-center gap-2">
          <Button variant="default">{isZh ? '主操作按钮' : 'Primary Action'}</Button>
          <Button variant="outline">{isZh ? '次级操作' : 'Secondary'}</Button>
          <Badge>{isZh ? '生产就绪' : 'Production'}</Badge>
          <Tag closable>{isZh ? '语义令牌 v3' : 'Semantic Token v3'}</Tag>
        </div>
        <div class="svadmin-token-inspector__sandbox-form flex flex-col gap-2">
          <Input value="svadmin-enterprise-cluster" addonBefore="env:" />
          <Alert
            title={isZh ? '局部主题与组件令牌实时生效' : 'Scoped Theme & Component Tokens Active'}
            description={isZh ? '所有变更仅作用于当前子树 CSS 变量，零运行时样式重编译。' : 'Overrides apply via scoped CSS custom properties with zero runtime CSS recompilation.'}
          />
        </div>
      </div>

      <div class="svadmin-token-inspector__anatomy flex flex-col gap-2 rounded-[0.625rem] border border-border bg-background p-3 text-xs" data-testid="token-inspector-anatomy-card">
        <div class="svadmin-token-inspector__anatomy-head flex items-center justify-between gap-2">
          <strong>{isZh ? 'DOM 语义槽位与 WCAG 2.1 对比度诊断' : 'DOM Slot Anatomy & WCAG 2.1 Contrast'}</strong>
          {#if inspected}
            <span class="svadmin-token-inspector__wcag rounded-full bg-muted px-2 py-0.5 text-[0.6875rem] font-semibold data-[level=AA]:bg-success/15 data-[level=AA]:text-success data-[level=AAA]:bg-success/15 data-[level=AAA]:text-success data-[level=Fail]:bg-destructive/15 data-[level=Fail]:text-destructive" data-level={inspected.contrast.level}>
              WCAG {inspected.contrast.level}{inspected.contrast.ratio !== null ? ` (${inspected.contrast.ratio}:1)` : ''}
            </span>
          {/if}
        </div>
        {#if inspected}
          <div class="svadmin-token-inspector__anatomy-grid grid grid-cols-2 gap-1.5 [&_span]:text-muted-foreground">
            <div><span>Tag:</span> <code>&lt;{inspected.tagName}&gt;</code></div>
            <div><span>Component:</span> <code>{inspected.componentName ?? '—'}</code></div>
            <div><span>data-slot:</span> <code>{inspected.slotAttr ?? '—'}</code></div>
            <div><span>Colors:</span> <code>{inspected.foregroundColor} / {inspected.backgroundColor}</code></div>
          </div>
          {#if inspected.availableSemanticSlots.length > 0}
            <div class="svadmin-token-inspector__slots flex flex-wrap items-center gap-1">
              <span>{isZh ? '可定制语义槽位 (classNames / styles):' : 'Customizable Semantic Slots:'}</span>
              {#each inspected.availableSemanticSlots as slotName (slotName)}
                <code class="svadmin-token-inspector__slot-chip rounded border border-border bg-card px-1.5 py-0.5 text-[0.6875rem]">{slotName}</code>
              {/each}
            </div>
          {/if}
        {:else}
          <p class="svadmin-token-inspector__hint m-0 text-muted-foreground">
            {isZh ? '将鼠标悬停在上方预览沙盒中的按钮、输入框或提示框上即可查看槽位解剖结构。' : 'Hover any control in the preview sandbox above to inspect its semantic anatomy and contrast ratio.'}
          </p>
        {/if}
      </div>

      <div class="svadmin-token-inspector__anatomy flex flex-col gap-2 rounded-[0.625rem] border border-border bg-background p-3 text-xs" data-testid="token-inspector-dual-audit">
        <div class="svadmin-token-inspector__anatomy-head flex items-center justify-between gap-2">
          <strong>{isZh ? '亮/暗双模式 WCAG 批量巡检与 10 阶色板' : 'Dual-Mode WCAG Contrast Audit & 10-Step Ramp'}</strong>
          <div class="flex items-center gap-2">
            <input
              type="color"
              class="size-6 cursor-pointer border-0 bg-transparent p-0"
              aria-label={isZh ? '品牌种子色' : 'Brand seed color'}
              data-testid="token-inspector-brand-seed"
              bind:value={brandSeedColor}
            />
            <span class="svadmin-token-inspector__wcag rounded-full bg-muted px-2 py-0.5 text-[0.6875rem] font-semibold data-[level=AA]:bg-success/15 data-[level=AA]:text-success data-[level=AAA]:bg-success/15 data-[level=AAA]:text-success data-[level=Fail]:bg-destructive/15 data-[level=Fail]:text-destructive" data-level={dualAudit.failedCount === 0 ? 'AA' : 'Fail'}>
              {dualAudit.passedCount}/{dualAudit.pairs.length} AA ({dualAudit.passRatePct}%)
            </span>
          </div>
        </div>
        <div class="grid grid-cols-10 gap-0.5" data-testid="token-inspector-tonal-ramp">
          {#each dualAudit.lightRamp as stepHex, stepIdx (`light-${stepIdx}`)}
            <span
              class="block h-4 rounded-[2px] border border-border"
              title={`Step ${stepIdx + 1}: ${stepHex}`}
              style="background:{stepHex};"
            ></span>
          {/each}
        </div>
        <div class="flex max-h-30 flex-col gap-1 overflow-y-auto">
          {#each dualAudit.pairs as pair (pair.id)}
            <div class="flex items-center justify-between gap-2 text-[0.6875rem]">
              <span class="text-muted-foreground">{pair.component} · {pair.label}</span>
              <code data-pair-passed={pair.passed ? 'true' : 'false'}>
                L {pair.lightRatio ?? '—'}:1 ({pair.lightLevel}) / D {pair.darkRatio ?? '—'}:1 ({pair.darkLevel})
              </code>
            </div>
          {/each}
        </div>
      </div>

      <div class="svadmin-token-inspector__export flex flex-col overflow-hidden rounded-[0.625rem] border border-border">
        <div class="svadmin-token-inspector__export-bar flex items-center justify-between border-b border-border bg-muted px-2.5 py-1.5">
          <div class="svadmin-token-inspector__tabs flex gap-1" role="tablist">
            <button
              type="button"
              role="tab"
              class="cursor-pointer rounded-md border border-transparent bg-transparent px-2 py-1 text-xs text-muted-foreground data-[active=true]:border-border data-[active=true]:bg-card data-[active=true]:font-medium data-[active=true]:text-foreground"
              aria-selected={exportFormat === 'svelte'}
              data-active={exportFormat === 'svelte' ? 'true' : undefined}
              onclick={() => { exportFormat = 'svelte'; }}
            >
              &lt;ConfigProvider&gt;
            </button>
            <button
              type="button"
              role="tab"
              class="cursor-pointer rounded-md border border-transparent bg-transparent px-2 py-1 text-xs text-muted-foreground data-[active=true]:border-border data-[active=true]:bg-card data-[active=true]:font-medium data-[active=true]:text-foreground"
              aria-selected={exportFormat === 'css'}
              data-active={exportFormat === 'css' ? 'true' : undefined}
              onclick={() => { exportFormat = 'css'; }}
            >
              .theme.css
            </button>
            <button
              type="button"
              role="tab"
              class="cursor-pointer rounded-md border border-transparent bg-transparent px-2 py-1 text-xs text-muted-foreground data-[active=true]:border-border data-[active=true]:bg-card data-[active=true]:font-medium data-[active=true]:text-foreground"
              aria-selected={exportFormat === 'dtcg'}
              data-active={exportFormat === 'dtcg' ? 'true' : undefined}
              onclick={() => { exportFormat = 'dtcg'; }}
            >
              W3C DTCG JSON
            </button>
          </div>
          <button type="button" class="svadmin-token-inspector__btn h-[1.875rem] cursor-pointer rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground" data-testid="token-inspector-copy" onclick={() => void copyExportCode()}>
            {copiedFeedback ? (isZh ? '已复制' : 'Copied') : (isZh ? '复制代码' : 'Copy')}
          </button>
        </div>
        <pre class="svadmin-token-inspector__code m-0 max-h-44 overflow-auto bg-background p-2.5 text-[0.6875rem] leading-[1.45]" data-testid="token-inspector-export-code">{exportedCode}</pre>
      </div>
    </div>
  </div>
</section>
