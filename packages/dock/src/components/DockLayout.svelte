<script lang="ts">
  import { onMount, onDestroy, mount, unmount } from 'svelte';
  import type { DockviewApi, SerializedDockview } from 'dockview';
  import { cn } from '../utils.js';
  import type { DockPanel } from './dock-layout.js';
  import { resolveDockLabels } from '../dock-i18n.js';
  import 'dockview/dist/styles/dockview.css';

  interface Props {
    panels: DockPanel[];
    layout?: SerializedDockview;
    /** Persist and restore the serialized layout under this localStorage key. */
    storageKey?: string | undefined;
    locale?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string;
    onlayout?: (layout: SerializedDockview) => void;
    onready?: (api: DockviewApi) => void;
  }

  let {
    panels,
    layout,
    storageKey,
    locale,
    ariaLabel,
    class: className,
    onlayout,
    onready,
  }: Props = $props();

  let host = $state<HTMLDivElement | null>(null);
  const resolvedAriaLabel = $derived(ariaLabel ?? resolveDockLabels(locale).ariaLabel);
  let dock = $state<{ dispose: () => void } | null>(null);
  let darkMode = $state(false);
  let error = $state('');
  const mounted = new Map<string, ReturnType<typeof mount>>();

  onMount(() => {
    let active = true;
    let disposeLayout: { dispose: () => void } | undefined;
    const syncColorScheme = () => {
      if (typeof document === 'undefined') return;
      const root = document.documentElement;
      darkMode =
        root.classList.contains('dark')
        || root.getAttribute('data-color-scheme') === 'dark'
        || Boolean(host?.closest('.dark, [data-color-scheme="dark"]'));
    };
    syncColorScheme();
    const observer = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(syncColorScheme)
      : null;
    observer?.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-color-scheme'] });

    void import('dockview').then(({ DockviewComponent }) => {
      if (!active || !host) return;

      const byId = new Map(panels.map((panel) => [panel.id, panel]));
      const component = new DockviewComponent(host, {
        createComponent: (options) => {
          const element = document.createElement('div');
          element.className = 'svadmin-dock__panel';
          const definition = byId.get(options.name) ?? byId.get(options.id);
          if (definition) {
            mounted.set(options.id, mount(definition.component, {
              target: element,
              props: definition.props ?? {},
            }));
          }
          return {
            element,
            init() {},
            dispose() {
              const instance = mounted.get(options.id);
              if (instance) unmount(instance);
              mounted.delete(options.id);
            },
          };
        },
      });

      let restored = layout;
      if (!restored && storageKey) {
        try {
          const raw = window.localStorage.getItem(storageKey);
          if (raw) restored = JSON.parse(raw) as SerializedDockview;
        } catch {
          restored = undefined;
        }
      }

      if (restored) {
        component.fromJSON(restored);
      } else {
        for (const panel of panels) {
          component.addPanel({
            id: panel.id,
            component: panel.id,
            title: panel.title,
            ...(panel.referencePanel === undefined
              ? {}
              : {
                  position: {
                    referencePanel: panel.referencePanel,
                    direction: panel.direction ?? 'right',
                  },
                }),
          });
        }
      }

      const persist = (next: SerializedDockview) => {
        if (storageKey) {
          try {
            window.localStorage.setItem(storageKey, JSON.stringify(next));
          } catch {
            // Private browsing or a full quota must not break the workspace.
          }
        }
      };

      persist(component.toJSON());
      disposeLayout = component.api.onDidLayoutChange(() => {
        const next = component.toJSON();
        onlayout?.(next);
        persist(next);
      });
      onready?.(component.api);
      dock = component;
    }).catch((cause: unknown) => {
      if (!active) return;
      error = cause instanceof Error ? cause.message : 'Dock engine failed to load.';
    });

    return () => {
      active = false;
      observer?.disconnect();
      disposeLayout?.dispose();
      for (const instance of mounted.values()) unmount(instance);
      mounted.clear();
      dock?.dispose();
      dock = null;
    };
  });

  onDestroy(() => {
    for (const instance of mounted.values()) unmount(instance);
    mounted.clear();
  });
</script>

<div
  class={cn(
    'svadmin-dock relative h-full min-h-72 w-full min-w-0 overflow-hidden rounded-md border border-border bg-background [&_.svadmin-dock__panel]:h-full [&_.svadmin-dock__panel]:w-full [&_.svadmin-dock__panel]:overflow-auto [&_.svadmin-dock__panel]:bg-background [&_.svadmin-dock__panel]:text-foreground',
    className,
  )}
>
  <div
    bind:this={host}
    class={cn(
      'svadmin-dock__host absolute inset-0 [--dv-active-sash-color:var(--primary)] [--dv-activegroup-hiddenpanel-tab-background-color:var(--muted)] [--dv-activegroup-hiddenpanel-tab-color:var(--muted-foreground)] [--dv-activegroup-visiblepanel-tab-background-color:var(--background)] [--dv-activegroup-visiblepanel-tab-color:var(--foreground)] [--dv-drag-over-background-color:var(--primary-light-1,color-mix(in_oklch,var(--primary)_16%,transparent))] [--dv-floating-box-shadow:var(--svadmin-shadow-overlay)] [--dv-group-view-background-color:var(--background)] [--dv-icon-hover-background-color:var(--svadmin-fill-2,var(--muted))] [--dv-inactivegroup-hiddenpanel-tab-background-color:var(--muted)] [--dv-inactivegroup-hiddenpanel-tab-color:var(--muted-foreground)] [--dv-inactivegroup-visiblepanel-tab-background-color:var(--background)] [--dv-inactivegroup-visiblepanel-tab-color:var(--muted-foreground)] [--dv-paneview-header-border-color:var(--border)] [--dv-separator-border:var(--border)] [--dv-tab-divider-color:var(--border)] [--dv-tabs-and-actions-container-background-color:var(--muted)]',
      darkMode ? 'dockview-theme-dark' : 'dockview-theme-light',
    )}
    role="region"
    aria-label={resolvedAriaLabel}
  ></div>
  {#if error}
    <p
      class="svadmin-dock__error absolute inset-x-3 top-3 z-[1] m-0 text-sm text-destructive"
      role="alert"
    >
      {error}
    </p>
  {/if}
</div>
