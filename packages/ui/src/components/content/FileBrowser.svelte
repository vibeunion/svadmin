<script module lang="ts">
  export interface FileBrowserItem {
    id: string;
    type?: string;
    size?: number;
    date?: Date | string | number;
    lazy?: boolean;
    data?: FileBrowserItem[];
    [key: string]: unknown;
  }

  export type FileBrowserData = FileBrowserItem[];
  export type FileBrowserInit = (api: unknown) => void;
  export type FileBrowserMenuOptions = (
    mode: string,
    item?: unknown,
  ) => Record<string, unknown>[] | false;

  export interface FileBrowserProps {
    data?: FileBrowserData;
    init?: FileBrowserInit;
    menuOptions?: FileBrowserMenuOptions;
    mode?: string;
    icons?: ((file: Record<string, unknown>, size: 'big' | 'small') => string | false) | 'simple';
    readonly?: boolean;
    words?: Record<string, unknown>;
    fonts?: boolean;
    class?: string;
    [key: string]: unknown;
  }
</script>

<script lang="ts">
  import { onMount, type Component, type Snippet } from 'svelte';

  interface SvarRuntime {
    Filemanager: Component<Record<string, unknown>>;
    Willow: Component<{ fonts?: boolean; children?: Snippet }>;
    Locale: Component<{ words?: Record<string, unknown>; children?: Snippet }>;
  }

  function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }

  function isComponent<TProps extends Record<string, unknown>>(value: unknown): value is Component<TProps> {
    return typeof value === 'function';
  }

  let {
    words, fonts = false, class: className = '',
    mode = 'table', icons = 'simple', readonly = true,
    ...managerProps
  }: FileBrowserProps = $props();

  let runtime = $state.raw<SvarRuntime | null>(null);
  let unavailable = $state(false);

  onMount(() => {
    let cancelled = false;
    // 可选对等依赖按需异步加载，避免未安装时阻塞主入口打包
    Promise.all([
      import('@svar-ui/svelte-filemanager'),
      import('@svar-ui/svelte-core'),
    ])
      .then(([filemanagerPkg, corePkg]) => {
        if (cancelled) return;
        const Filemanager = isRecord(filemanagerPkg) ? filemanagerPkg['Filemanager'] : undefined;
        const Willow = isRecord(filemanagerPkg) ? filemanagerPkg['Willow'] : undefined;
        const Locale = isRecord(corePkg) ? corePkg['Locale'] : undefined;
        if (
          isComponent<Record<string, unknown>>(Filemanager) &&
          isComponent<{ fonts?: boolean; children?: Snippet }>(Willow) &&
          isComponent<{ words?: Record<string, unknown>; children?: Snippet }>(Locale)
        ) {
          runtime = { Filemanager, Willow, Locale };
        } else {
          unavailable = true;
        }
      })
      .catch(() => {
        if (!cancelled) unavailable = true;
      });
    return () => {
      cancelled = true;
    };
  });
</script>

<div class={'svadmin-file-browser ' + className} data-slot="file-browser">
  {#if runtime}
    {@const Willow = runtime.Willow}
    {@const Locale = runtime.Locale}
    {@const Filemanager = runtime.Filemanager}
    <Willow {fonts}>
      <Locale words={words ?? {}}>
        <Filemanager {...managerProps} {mode} {icons} {readonly} />
      </Locale>
    </Willow>
  {:else if unavailable}
    <div class="svadmin-file-browser__fallback" role="status">
      FileBrowser requires optional peer dependencies @svar-ui/svelte-filemanager and @svar-ui/svelte-core.
    </div>
  {/if}
</div>

<style>
  .svadmin-file-browser { height: 32rem; min-width: 0; max-width: 100%; overflow: hidden; }
  .svadmin-file-browser :global(.wx-willow-theme) { --wx-font-family: inherit; --wx-fm-box-shadow: none; }
  .svadmin-file-browser__fallback { padding: 1rem; font-size: 0.875rem; color: var(--muted-foreground); }
</style>
