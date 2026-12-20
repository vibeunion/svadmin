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

<section class="svadmin-token-inspector" data-svadmin-component="TokenAnatomyInspector" data-testid="token-anatomy-inspector">
  <header class="svadmin-token-inspector__header">
    <div>
      <h3 class="svadmin-token-inspector__title">
        {isZh ? '实时组件令牌与 DOM 语义槽位检查器' : 'Live Component Token & DOM Anatomy Inspector'}
      </h3>
      <p class="svadmin-token-inspector__subtitle">
        {isZh
          ? `${groups.length} 个组件组 · ${COMPONENT_TOKEN_REGISTRY.length} 项语义令牌 · 已定制 ${overrideCount} 项`
          : `${groups.length} groups · ${COMPONENT_TOKEN_REGISTRY.length} tokens · ${overrideCount} active overrides`}
      </p>
    </div>
    <div class="svadmin-token-inspector__toolbar">
      <label class="svadmin-token-inspector__toggle">
        <input type="checkbox" bind:checked={inspectEnabled} data-testid="token-inspector-hover-toggle" />
        <span>{isZh ? '悬停检查 DOM 槽位与对比度' : 'Hover DOM Anatomy & Contrast'}</span>
      </label>
      {#if overrideCount > 0}
        <button type="button" class="svadmin-token-inspector__btn" data-testid="token-inspector-reset" onclick={resetAllOverrides}>
          {isZh ? '重置全部' : 'Reset All'}
        </button>
      {/if}
    </div>
  </header>

  <div class="svadmin-token-inspector__grid">
    <!-- Left column: component token editor across 47 groups -->
    <div class="svadmin-token-inspector__panel">
      <div class="svadmin-token-inspector__filters">
        <select
          class="svadmin-token-inspector__select"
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
          class="svadmin-token-inspector__search"
          placeholder={isZh ? '搜索令牌名 / CSS 变量…' : 'Search token or CSS var…'}
          aria-label={isZh ? '搜索组件令牌' : 'Search component tokens'}
          data-testid="token-inspector-search"
          bind:value={searchQuery}
        />
      </div>

      <div class="svadmin-token-inspector__list" role="list">
        {#each visibleSpecs as spec (`${spec.component}.${spec.token}`)}
          {@const currentVal = overrides[spec.component]?.[spec.token] ?? ''}
          <div class="svadmin-token-inspector__row" role="listitem" data-token-var={spec.cssVar}>
            <div class="svadmin-token-inspector__meta">
              <div class="svadmin-token-inspector__key">
                <strong>{spec.component}.{spec.token}</strong>
                <code>{spec.cssVar}</code>
              </div>
              <span class="svadmin-token-inspector__desc">
                {isZh ? spec.descriptionZh : spec.description}
              </span>
            </div>
            <input
              type="text"
              class="svadmin-token-inspector__input"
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
    <div class="svadmin-token-inspector__right">
      <!-- svelte-ignore a11y_mouse_events_have_key_events -->
      <div
        class="svadmin-token-inspector__sandbox"
        style={livePreviewStyle}
        role="region"
        aria-label={isZh ? '实时组件预览沙盒' : 'Live component preview sandbox'}
        data-testid="token-inspector-sandbox"
        onmouseover={handleSandboxPointerOver}
      >
        <div class="svadmin-token-inspector__sandbox-head">
          <span>{isZh ? '实时预览沙盒（移动鼠标悬停任意元素查看槽位解剖与 WCAG 对比度）' : 'Live Preview Sandbox (Hover elements to inspect slots & WCAG contrast)'}</span>
        </div>
        <div class="svadmin-token-inspector__sandbox-items">
          <Button variant="default">{isZh ? '主操作按钮' : 'Primary Action'}</Button>
          <Button variant="outline">{isZh ? '次级操作' : 'Secondary'}</Button>
          <Badge>{isZh ? '生产就绪' : 'Production'}</Badge>
          <Tag closable>{isZh ? '语义令牌 v3' : 'Semantic Token v3'}</Tag>
        </div>
        <div class="svadmin-token-inspector__sandbox-form">
          <Input value="svadmin-enterprise-cluster" addonBefore="env:" />
          <Alert
            title={isZh ? '局部主题与组件令牌实时生效' : 'Scoped Theme & Component Tokens Active'}
            description={isZh ? '所有变更仅作用于当前子树 CSS 变量，零运行时样式重编译。' : 'Overrides apply via scoped CSS custom properties with zero runtime CSS recompilation.'}
          />
        </div>
      </div>

      <div class="svadmin-token-inspector__anatomy" data-testid="token-inspector-anatomy-card">
        <div class="svadmin-token-inspector__anatomy-head">
          <strong>{isZh ? 'DOM 语义槽位与 WCAG 2.1 对比度诊断' : 'DOM Slot Anatomy & WCAG 2.1 Contrast'}</strong>
          {#if inspected}
            <span class="svadmin-token-inspector__wcag" data-level={inspected.contrast.level}>
              WCAG {inspected.contrast.level}{inspected.contrast.ratio !== null ? ` (${inspected.contrast.ratio}:1)` : ''}
            </span>
          {/if}
        </div>
        {#if inspected}
          <div class="svadmin-token-inspector__anatomy-grid">
            <div><span>Tag:</span> <code>&lt;{inspected.tagName}&gt;</code></div>
            <div><span>Component:</span> <code>{inspected.componentName ?? '—'}</code></div>
            <div><span>data-slot:</span> <code>{inspected.slotAttr ?? '—'}</code></div>
            <div><span>Colors:</span> <code>{inspected.foregroundColor} / {inspected.backgroundColor}</code></div>
          </div>
          {#if inspected.availableSemanticSlots.length > 0}
            <div class="svadmin-token-inspector__slots">
              <span>{isZh ? '可定制语义槽位 (classNames / styles):' : 'Customizable Semantic Slots:'}</span>
              {#each inspected.availableSemanticSlots as slotName (slotName)}
                <code class="svadmin-token-inspector__slot-chip">{slotName}</code>
              {/each}
            </div>
          {/if}
        {:else}
          <p class="svadmin-token-inspector__hint">
            {isZh ? '将鼠标悬停在上方预览沙盒中的按钮、输入框或提示框上即可查看槽位解剖结构。' : 'Hover any control in the preview sandbox above to inspect its semantic anatomy and contrast ratio.'}
          </p>
        {/if}
      </div>

      <div class="svadmin-token-inspector__anatomy" data-testid="token-inspector-dual-audit">
        <div class="svadmin-token-inspector__anatomy-head">
          <strong>{isZh ? '亮/暗双模式 WCAG 批量巡检与 10 阶色板' : 'Dual-Mode WCAG Contrast Audit & 10-Step Ramp'}</strong>
          <div style="display:flex;align-items:center;gap:0.5rem;">
            <input
              type="color"
              aria-label={isZh ? '品牌种子色' : 'Brand seed color'}
              data-testid="token-inspector-brand-seed"
              bind:value={brandSeedColor}
              style="width:1.5rem;height:1.5rem;border:0;padding:0;background:transparent;cursor:pointer;"
            />
            <span class="svadmin-token-inspector__wcag" data-level={dualAudit.failedCount === 0 ? 'AA' : 'Fail'}>
              {dualAudit.passedCount}/{dualAudit.pairs.length} AA ({dualAudit.passRatePct}%)
            </span>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:2px;" data-testid="token-inspector-tonal-ramp">
          {#each dualAudit.lightRamp as stepHex, stepIdx (`light-${stepIdx}`)}
            <span
              title={`Step ${stepIdx + 1}: ${stepHex}`}
              style="display:block;height:1rem;border-radius:2px;background:{stepHex};border:1px solid var(--border);"
            ></span>
          {/each}
        </div>
        <div style="display:flex;flex-direction:column;gap:0.25rem;max-height:7.5rem;overflow-y:auto;">
          {#each dualAudit.pairs as pair (pair.id)}
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;font-size:0.6875rem;">
              <span style="color:var(--muted-foreground);">{pair.component} · {pair.label}</span>
              <code data-pair-passed={pair.passed ? 'true' : 'false'}>
                L {pair.lightRatio ?? '—'}:1 ({pair.lightLevel}) / D {pair.darkRatio ?? '—'}:1 ({pair.darkLevel})
              </code>
            </div>
          {/each}
        </div>
      </div>

      <div class="svadmin-token-inspector__export">
        <div class="svadmin-token-inspector__export-bar">
          <div class="svadmin-token-inspector__tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={exportFormat === 'svelte'}
              data-active={exportFormat === 'svelte' ? 'true' : undefined}
              onclick={() => { exportFormat = 'svelte'; }}
            >
              &lt;ConfigProvider&gt;
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={exportFormat === 'css'}
              data-active={exportFormat === 'css' ? 'true' : undefined}
              onclick={() => { exportFormat = 'css'; }}
            >
              .theme.css
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={exportFormat === 'dtcg'}
              data-active={exportFormat === 'dtcg' ? 'true' : undefined}
              onclick={() => { exportFormat = 'dtcg'; }}
            >
              W3C DTCG JSON
            </button>
          </div>
          <button type="button" class="svadmin-token-inspector__btn" data-testid="token-inspector-copy" onclick={() => void copyExportCode()}>
            {copiedFeedback ? (isZh ? '已复制' : 'Copied') : (isZh ? '复制代码' : 'Copy')}
          </button>
        </div>
        <pre class="svadmin-token-inspector__code" data-testid="token-inspector-export-code">{exportedCode}</pre>
      </div>
    </div>
  </div>
</section>

<style>
  .svadmin-token-inspector {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: var(--card);
    color: var(--foreground);
  }
  .svadmin-token-inspector__header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--border);
  }
  .svadmin-token-inspector__title { margin: 0; font-size: 1rem; font-weight: 600; }
  .svadmin-token-inspector__subtitle { margin: 0.25rem 0 0; color: var(--muted-foreground); font-size: 0.75rem; }
  .svadmin-token-inspector__toolbar { display: flex; align-items: center; gap: 0.75rem; }
  .svadmin-token-inspector__toggle { display: inline-flex; align-items: center; gap: 0.375rem; font-size: 0.75rem; cursor: pointer; }
  .svadmin-token-inspector__btn {
    height: 1.875rem;
    padding: 0 0.75rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--background);
    color: var(--foreground);
    font-size: 0.75rem;
    font-weight: 500;
    cursor: pointer;
  }
  .svadmin-token-inspector__grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(20rem, 1fr));
    gap: 1rem;
  }
  .svadmin-token-inspector__panel,
  .svadmin-token-inspector__right {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    min-width: 0;
  }
  .svadmin-token-inspector__filters { display: flex; gap: 0.5rem; }
  .svadmin-token-inspector__select,
  .svadmin-token-inspector__search,
  .svadmin-token-inspector__input {
    height: 2rem;
    padding: 0 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--background);
    color: var(--foreground);
    font-size: 0.75rem;
  }
  .svadmin-token-inspector__search { flex: 1; min-width: 0; }
  .svadmin-token-inspector__list {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    max-height: 24rem;
    overflow-y: auto;
    padding-right: 0.25rem;
  }
  .svadmin-token-inspector__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--background);
  }
  .svadmin-token-inspector__meta { display: flex; flex-direction: column; gap: 0.125rem; min-width: 0; flex: 1; }
  .svadmin-token-inspector__key { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem; font-size: 0.75rem; }
  .svadmin-token-inspector__key code { color: var(--muted-foreground); font-size: 0.6875rem; }
  .svadmin-token-inspector__desc { color: var(--muted-foreground); font-size: 0.6875rem; }
  .svadmin-token-inspector__input { width: 9.5rem; flex-shrink: 0; }
  .svadmin-token-inspector__sandbox {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.875rem;
    border: 1px dashed var(--border);
    border-radius: 0.625rem;
    background: var(--background);
  }
  .svadmin-token-inspector__sandbox-head { color: var(--muted-foreground); font-size: 0.75rem; }
  .svadmin-token-inspector__sandbox-items { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .svadmin-token-inspector__sandbox-form { display: flex; flex-direction: column; gap: 0.5rem; }
  .svadmin-token-inspector__anatomy {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.75rem;
    border: 1px solid var(--border);
    border-radius: 0.625rem;
    background: var(--background);
    font-size: 0.75rem;
  }
  .svadmin-token-inspector__anatomy-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .svadmin-token-inspector__wcag {
    padding: 0.125rem 0.5rem;
    border-radius: 9999px;
    background: var(--muted);
    font-size: 0.6875rem;
    font-weight: 600;
  }
  .svadmin-token-inspector__wcag[data-level='AAA'],
  .svadmin-token-inspector__wcag[data-level='AA'] {
    background: color-mix(in oklab, var(--success) 14%, transparent);
    color: var(--success);
  }
  .svadmin-token-inspector__wcag[data-level='Fail'] {
    background: color-mix(in oklab, var(--destructive) 14%, transparent);
    color: var(--destructive);
  }
  .svadmin-token-inspector__anatomy-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.375rem;
  }
  .svadmin-token-inspector__anatomy-grid span { color: var(--muted-foreground); }
  .svadmin-token-inspector__slots { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; }
  .svadmin-token-inspector__slot-chip {
    padding: 0.125rem 0.375rem;
    border: 1px solid var(--border);
    border-radius: 0.25rem;
    background: var(--card);
    font-size: 0.6875rem;
  }
  .svadmin-token-inspector__hint { margin: 0; color: var(--muted-foreground); }
  .svadmin-token-inspector__export {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--border);
    border-radius: 0.625rem;
    overflow: hidden;
  }
  .svadmin-token-inspector__export-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.375rem 0.625rem;
    border-bottom: 1px solid var(--border);
    background: var(--muted);
  }
  .svadmin-token-inspector__tabs { display: flex; gap: 0.25rem; }
  .svadmin-token-inspector__tabs button {
    padding: 0.25rem 0.5rem;
    border: 1px solid transparent;
    border-radius: 0.375rem;
    background: transparent;
    color: var(--muted-foreground);
    font-size: 0.75rem;
    cursor: pointer;
  }
  .svadmin-token-inspector__tabs button[data-active='true'] {
    border-color: var(--border);
    background: var(--card);
    color: var(--foreground);
    font-weight: 500;
  }
  .svadmin-token-inspector__code {
    margin: 0;
    max-height: 11rem;
    overflow: auto;
    padding: 0.625rem;
    background: var(--background);
    font-size: 0.6875rem;
    line-height: 1.45;
  }
</style>
