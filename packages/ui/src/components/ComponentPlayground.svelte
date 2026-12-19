<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import ConfigProvider from './ConfigProvider.svelte';

  export type PlaygroundDialKind = 'select' | 'boolean' | 'text' | 'number';

  export interface PlaygroundDialOption {
    readonly label: string;
    readonly value: string | number;
  }

  export interface PlaygroundPropDial {
    readonly name: string;
    readonly label: string;
    readonly kind: PlaygroundDialKind;
    readonly defaultValue: string | number | boolean;
    readonly options?: readonly PlaygroundDialOption[];
    readonly min?: number;
    readonly max?: number;
  }

  export interface ComponentPlaygroundProps {
    readonly title: string;
    readonly componentName: string;
    readonly description?: string;
    readonly dials: readonly PlaygroundPropDial[];
    readonly locale?: 'en' | 'zh';
    readonly defaultExpandedCode?: boolean;
    readonly buildSource?: (values: Readonly<Record<string, string | number | boolean>>) => string;
    readonly preview?: Snippet<[Readonly<Record<string, string | number | boolean>>]>;
  }

  let {
    title,
    componentName,
    description,
    dials,
    locale = 'zh',
    defaultExpandedCode = false,
    buildSource,
    preview,
  }: ComponentPlaygroundProps = $props();

  const isZh = $derived(locale === 'zh');

  let dialValues = $state<Record<string, string | number | boolean>>(
    untrack(() => {
      const init: Record<string, string | number | boolean> = {};
      for (const dial of dials) {
        init[dial.name] = dial.defaultValue;
      }
      return init;
    }),
  );
  let previewTheme = $state<'light' | 'dark'>('light');
  let previewDensity = $state<'compact' | 'default' | 'comfortable'>('default');
  let codeExpanded = $state(untrack(() => defaultExpandedCode));
  let copied = $state(false);

  function defaultSourceBuilder(vals: Readonly<Record<string, string | number | boolean>>): string {
    const attrs: string[] = [];
    for (const dial of dials) {
      const v = vals[dial.name];
      if (v === undefined || v === '') continue;
      if (typeof v === 'boolean') {
        if (v) attrs.push(dial.name);
        else attrs.push(`${dial.name}={false}`);
      } else if (typeof v === 'number') {
        attrs.push(`${dial.name}={${v}}`);
      } else {
        attrs.push(`${dial.name}="${v}"`);
      }
    }
    const propStr = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
    const closeScript = '</' + 'script>';
    return `<script lang="ts">\n  import { ${componentName} } from '@svadmin/ui';\n${closeScript}\n\n<${componentName}${propStr} />`;
  }

  const generatedSource = $derived(
    buildSource ? buildSource(dialValues) : defaultSourceBuilder(dialValues),
  );

  function resetDials(): void {
    const next: Record<string, string | number | boolean> = {};
    for (const dial of dials) {
      next[dial.name] = dial.defaultValue;
    }
    dialValues = next;
  }

  async function copySource(): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(generatedSource).catch(() => {});
    }
    copied = true;
    setTimeout(() => {
      copied = false;
    }, 1500);
  }
</script>

<section
  class="svadmin-playground"
  data-svadmin-component="ComponentPlayground"
  data-testid="component-playground"
>
  <header class="svadmin-playground__head">
    <div>
      <h3 class="svadmin-playground__title">{title}</h3>
      {#if description}
        <p class="svadmin-playground__desc">{description}</p>
      {/if}
    </div>
    <div class="svadmin-playground__toolbar">
      <button
        type="button"
        class="svadmin-playground__chip"
        data-testid="playground-theme-toggle"
        onclick={() => {
          previewTheme = previewTheme === 'light' ? 'dark' : 'light';
        }}
      >
        {previewTheme === 'dark' ? (isZh ? '暗色容器' : 'Dark Scope') : (isZh ? '亮色容器' : 'Light Scope')}
      </button>
      <select
        class="svadmin-playground__select"
        aria-label={isZh ? '预览密度' : 'Preview density'}
        data-testid="playground-density-select"
        bind:value={previewDensity}
      >
        <option value="compact">{isZh ? '紧凑 (Compact)' : 'Compact'}</option>
        <option value="default">{isZh ? '标准 (Default)' : 'Default'}</option>
        <option value="comfortable">{isZh ? '宽松 (Comfortable)' : 'Comfortable'}</option>
      </select>
      <button type="button" class="svadmin-playground__chip" onclick={resetDials}>
        {isZh ? '重置参数' : 'Reset'}
      </button>
    </div>
  </header>

  <div class="svadmin-playground__body">
    <div class="svadmin-playground__stage" data-testid="playground-stage" data-preview-theme={previewTheme}>
      <ConfigProvider theme={previewTheme} density={previewDensity} scopedContainer>
        <div class="svadmin-playground__canvas">
          {#if preview}
            {@render preview(dialValues)}
          {:else}
            <code class="text-xs">&lt;{componentName} /&gt;</code>
          {/if}
        </div>
      </ConfigProvider>
    </div>

    <aside class="svadmin-playground__controls" aria-label={isZh ? '属性控制台' : 'Props controls'}>
      {#each dials as dial (dial.name)}
        <label class="svadmin-playground__dial">
          <span class="svadmin-playground__dial-label">{dial.label}</span>
          {#if dial.kind === 'boolean'}
            <input
              type="checkbox"
              data-playground-dial={dial.name}
              checked={Boolean(dialValues[dial.name])}
              onchange={(e) => {
                dialValues = { ...dialValues, [dial.name]: (e.currentTarget as HTMLInputElement).checked };
              }}
            />
          {:else if dial.kind === 'select' && dial.options}
            <select
              class="svadmin-playground__select"
              data-playground-dial={dial.name}
              value={String(dialValues[dial.name] ?? '')}
              onchange={(e) => {
                const raw = (e.currentTarget as HTMLSelectElement).value;
                const matched = dial.options?.find((o) => String(o.value) === raw);
                dialValues = { ...dialValues, [dial.name]: matched ? matched.value : raw };
              }}
            >
              {#each dial.options as opt (`${dial.name}:${opt.value}`)}
                <option value={String(opt.value)}>{opt.label}</option>
              {/each}
            </select>
          {:else if dial.kind === 'number'}
            <input
              type="number"
              class="svadmin-playground__input"
              data-playground-dial={dial.name}
              min={dial.min}
              max={dial.max}
              value={Number(dialValues[dial.name] ?? 0)}
              oninput={(e) => {
                const parsed = Number((e.currentTarget as HTMLInputElement).value);
                dialValues = { ...dialValues, [dial.name]: Number.isFinite(parsed) ? parsed : 0 };
              }}
            />
          {:else}
            <input
              type="text"
              class="svadmin-playground__input"
              data-playground-dial={dial.name}
              value={String(dialValues[dial.name] ?? '')}
              oninput={(e) => {
                dialValues = { ...dialValues, [dial.name]: (e.currentTarget as HTMLInputElement).value };
              }}
            />
          {/if}
        </label>
      {/each}
    </aside>
  </div>

  <footer class="svadmin-playground__foot">
    <div class="svadmin-playground__foot-bar">
      <button
        type="button"
        class="svadmin-playground__chip"
        data-testid="playground-toggle-code"
        onclick={() => {
          codeExpanded = !codeExpanded;
        }}
      >
        {codeExpanded ? (isZh ? '收起 Svelte 5 源码' : 'Hide Svelte 5 Code') : (isZh ? '查看 Svelte 5 源码' : 'Show Svelte 5 Code')}
      </button>
      <button
        type="button"
        class="svadmin-playground__chip"
        data-testid="playground-copy-code"
        onclick={() => void copySource()}
      >
        {copied ? (isZh ? '已复制' : 'Copied') : (isZh ? '一键复制代码' : 'Copy Code')}
      </button>
    </div>
    {#if codeExpanded}
      <pre class="svadmin-playground__code" data-testid="playground-source-code">{generatedSource}</pre>
    {/if}
  </footer>
</section>

<style>
  .svadmin-playground {
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: var(--card);
    color: var(--foreground);
    overflow: hidden;
  }
  .svadmin-playground__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.875rem 1rem;
    border-bottom: 1px solid var(--border);
  }
  .svadmin-playground__title { margin: 0; font-size: 0.9375rem; font-weight: 600; }
  .svadmin-playground__desc { margin: 0.2rem 0 0; color: var(--muted-foreground); font-size: 0.75rem; }
  .svadmin-playground__toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .svadmin-playground__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 15.5rem;
  }
  @media (max-width: 768px) {
    .svadmin-playground__body { grid-template-columns: 1fr; }
  }
  .svadmin-playground__stage {
    min-width: 0;
    border-inline-end: 1px solid var(--border);
  }
  .svadmin-playground__canvas {
    min-height: 10rem;
    padding: 1.25rem;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--background);
    color: var(--foreground);
  }
  .svadmin-playground__controls {
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
    padding: 0.875rem;
    background: var(--muted);
  }
  .svadmin-playground__dial {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    font-size: 0.75rem;
  }
  .svadmin-playground__dial-label { font-weight: 500; color: var(--foreground); }
  .svadmin-playground__select,
  .svadmin-playground__input,
  .svadmin-playground__chip {
    height: 1.875rem;
    padding: 0 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--card);
    color: var(--foreground);
    font-size: 0.75rem;
  }
  .svadmin-playground__chip { cursor: pointer; font-weight: 500; }
  .svadmin-playground__input,
  .svadmin-playground__select { max-width: 8.5rem; }
  .svadmin-playground__foot { border-top: 1px solid var(--border); }
  .svadmin-playground__foot-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 1rem;
    background: var(--muted);
  }
  .svadmin-playground__code {
    margin: 0;
    padding: 0.75rem 1rem;
    background: var(--background);
    font-size: 0.75rem;
    line-height: 1.45;
    overflow-x: auto;
  }
</style>
