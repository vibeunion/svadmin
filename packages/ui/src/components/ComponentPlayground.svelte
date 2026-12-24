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
  class="svadmin-playground overflow-hidden rounded-xl border border-border bg-card text-foreground"
  data-svadmin-component="ComponentPlayground"
  data-testid="component-playground"
>
  <header class="svadmin-playground__head flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5">
    <div>
      <h3 class="svadmin-playground__title m-0 text-[0.9375rem] font-semibold">{title}</h3>
      {#if description}
        <p class="svadmin-playground__desc mt-0.5 mb-0 text-xs text-muted-foreground">{description}</p>
      {/if}
    </div>
    <div class="svadmin-playground__toolbar flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="svadmin-playground__chip h-[1.875rem] cursor-pointer rounded-md border border-border bg-card px-2 text-xs font-medium text-foreground"
        data-testid="playground-theme-toggle"
        onclick={() => {
          previewTheme = previewTheme === 'light' ? 'dark' : 'light';
        }}
      >
        {previewTheme === 'dark' ? (isZh ? '暗色容器' : 'Dark Scope') : (isZh ? '亮色容器' : 'Light Scope')}
      </button>
      <select
        class="svadmin-playground__select h-[1.875rem] max-w-[8.5rem] rounded-md border border-border bg-card px-2 text-xs text-foreground"
        aria-label={isZh ? '预览密度' : 'Preview density'}
        data-testid="playground-density-select"
        bind:value={previewDensity}
      >
        <option value="compact">{isZh ? '紧凑 (Compact)' : 'Compact'}</option>
        <option value="default">{isZh ? '标准 (Default)' : 'Default'}</option>
        <option value="comfortable">{isZh ? '宽松 (Comfortable)' : 'Comfortable'}</option>
      </select>
      <button type="button" class="svadmin-playground__chip h-[1.875rem] cursor-pointer rounded-md border border-border bg-card px-2 text-xs font-medium text-foreground" onclick={resetDials}>
        {isZh ? '重置参数' : 'Reset'}
      </button>
    </div>
  </header>

  <div class="svadmin-playground__body grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_15.5rem]">
    <div class="svadmin-playground__stage min-w-0 border-e border-border" data-testid="playground-stage" data-preview-theme={previewTheme}>
      <ConfigProvider theme={previewTheme} density={previewDensity} scopedContainer>
        <div class="svadmin-playground__canvas flex min-h-40 items-center justify-center bg-background p-5 text-foreground">
          {#if preview}
            {@render preview(dialValues)}
          {:else}
            <code class="text-xs">&lt;{componentName} /&gt;</code>
          {/if}
        </div>
      </ConfigProvider>
    </div>

    <aside class="svadmin-playground__controls flex flex-col gap-2.5 bg-muted p-3.5" aria-label={isZh ? '属性控制台' : 'Props controls'}>
      {#each dials as dial (dial.name)}
        <label class="svadmin-playground__dial flex items-center justify-between gap-2 text-xs">
          <span class="svadmin-playground__dial-label font-medium text-foreground">{dial.label}</span>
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
              class="svadmin-playground__select h-[1.875rem] max-w-[8.5rem] rounded-md border border-border bg-card px-2 text-xs text-foreground"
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
              class="svadmin-playground__input h-[1.875rem] max-w-[8.5rem] rounded-md border border-border bg-card px-2 text-xs text-foreground"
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
              class="svadmin-playground__input h-[1.875rem] max-w-[8.5rem] rounded-md border border-border bg-card px-2 text-xs text-foreground"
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

  <footer class="svadmin-playground__foot border-t border-border">
    <div class="svadmin-playground__foot-bar flex items-center justify-between bg-muted px-4 py-2">
      <button
        type="button"
        class="svadmin-playground__chip h-[1.875rem] cursor-pointer rounded-md border border-border bg-card px-2 text-xs font-medium text-foreground"
        data-testid="playground-toggle-code"
        onclick={() => {
          codeExpanded = !codeExpanded;
        }}
      >
        {codeExpanded ? (isZh ? '收起 Svelte 5 源码' : 'Hide Svelte 5 Code') : (isZh ? '查看 Svelte 5 源码' : 'Show Svelte 5 Code')}
      </button>
      <button
        type="button"
        class="svadmin-playground__chip h-[1.875rem] cursor-pointer rounded-md border border-border bg-card px-2 text-xs font-medium text-foreground"
        data-testid="playground-copy-code"
        onclick={() => void copySource()}
      >
        {copied ? (isZh ? '已复制' : 'Copied') : (isZh ? '一键复制代码' : 'Copy Code')}
      </button>
    </div>
    {#if codeExpanded}
      <pre class="svadmin-playground__code m-0 overflow-x-auto bg-background px-4 py-3 text-xs leading-[1.45]" data-testid="playground-source-code">{generatedSource}</pre>
    {/if}
  </footer>
</section>
