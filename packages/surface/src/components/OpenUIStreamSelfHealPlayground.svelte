<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { styledSurfaceCatalog, type SurfaceRenderCatalog } from '../catalog.js';
  import { sanitizeOpenUIInFlightLines } from '../openui-line-sanitizer.js';
  import { sanitizeOpenUIProgramLines } from '../openui-reliability.js';
  import type { SurfaceParamValues } from '../reactive-params.js';
  import type { SurfaceDataProvider, SurfacePolicy } from '../types.js';
  import LiveOpenUISurfaceBridge from './LiveOpenUISurfaceBridge.svelte';

  export type PlaygroundThemePane = 'light' | 'dark' | 'mini';

  export interface OpenUIStreamSelfHealPlaygroundProps {
    readonly dsl: string;
    readonly policy: SurfacePolicy;
    readonly catalog?: SurfaceRenderCatalog | undefined;
    readonly dataProvider?: SurfaceDataProvider | undefined;
    readonly paramOverrides?: SurfaceParamValues | undefined;
    readonly stepIntervalMs?: number | undefined;
    readonly defaultVisibleThemes?: readonly PlaygroundThemePane[] | undefined;
    readonly onApplyHealedDsl?: ((healedDsl: string) => void) | undefined;
  }

  const SMALL_MODEL_FAULT_PRESET = [
    'root = Surface("ops", "Edge Gateway Health", [], [kpi1, kpi2])',
    '$region = "APAC"',
    "- const kpi1 := StatCard('P99 Latency', '38ms', );",
    "2. kpi2 = StatCard('Active Nodes', '128', ",
  ].join('\n');

  let {
    dsl,
    policy,
    catalog = styledSurfaceCatalog,
    dataProvider,
    paramOverrides = {},
    stepIntervalMs = 220,
    defaultVisibleThemes = ['light', 'dark', 'mini'],
    onApplyHealedDsl,
  }: OpenUIStreamSelfHealPlaygroundProps = $props();

  let workingSource = $state(untrack(() => dsl || SMALL_MODEL_FAULT_PRESET));
  let frameIndex = $state<number | null>(null);
  let playing = $state(false);
  let visibleThemes = $state<PlaygroundThemePane[]>(untrack(() => [...defaultVisibleThemes]));
  let playTimer: ReturnType<typeof setInterval> | null = null;

  $effect(() => {
    if (dsl && dsl !== workingSource && !playing && frameIndex === null) {
      workingSource = dsl;
    }
  });

  const frames = $derived.by<string[]>(() => {
    const lines = workingSource.split(/\r?\n/u).filter((l) => l.trim().length > 0);
    return lines.length > 0 ? lines : [''];
  });

  const activeFrame = $derived(frameIndex === null ? frames.length : Math.max(0, Math.min(frameIndex, frames.length)));
  const isStreamingFrame = $derived(activeFrame < frames.length);
  const partialRawText = $derived(frames.slice(0, activeFrame).join('\n'));

  const lineHealResult = $derived(
    sanitizeOpenUIInFlightLines(partialRawText, { streaming: false }),
  );
  const structuralResult = $derived(
    sanitizeOpenUIProgramLines(lineHealResult.program, { catalog }),
  );

  function stopPlayback(): void {
    playing = false;
    if (playTimer !== null) {
      clearInterval(playTimer);
      playTimer = null;
    }
  }

  function togglePlayback(): void {
    if (playing) {
      stopPlayback();
      return;
    }
    if (activeFrame >= frames.length) {
      frameIndex = 0;
    }
    playing = true;
    playTimer = setInterval(() => {
      const next = (frameIndex ?? 0) + 1;
      if (next >= frames.length) {
        frameIndex = frames.length;
        stopPlayback();
      } else {
        frameIndex = next;
      }
    }, Math.max(60, stepIntervalMs));
  }

  function toggleThemePane(theme: PlaygroundThemePane): void {
    if (visibleThemes.includes(theme)) {
      if (visibleThemes.length > 1) {
        visibleThemes = visibleThemes.filter((t) => t !== theme);
      }
    } else {
      visibleThemes = [...visibleThemes, theme];
    }
  }

  onDestroy(stopPlayback);
</script>

<div class="svadmin-openui-selfheal flex flex-col gap-3" data-testid="openui-self-heal-playground">
  <div class="svadmin-openui-selfheal__toolbar flex flex-wrap items-center justify-between gap-2">
    <div class="svadmin-openui-selfheal__controls flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        class="svadmin-openui-selfheal__btn cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-xs text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
        data-testid="openui-selfheal-play"
        onclick={togglePlayback}
      >
        {playing ? 'Pause' : 'Play Frames'}
      </button>
      <button
        type="button"
        class="svadmin-openui-selfheal__btn cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-xs text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] disabled:cursor-not-allowed disabled:opacity-50"
        data-testid="openui-selfheal-step"
        disabled={activeFrame >= frames.length}
        onclick={() => { stopPlayback(); frameIndex = Math.min(frames.length, activeFrame + 1); }}
      >
        Step +1
      </button>
      <button
        type="button"
        class="svadmin-openui-selfheal__btn cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-xs text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
        data-testid="openui-selfheal-load-fault"
        onclick={() => { stopPlayback(); workingSource = SMALL_MODEL_FAULT_PRESET; frameIndex = frames.length; }}
      >
        Load Small-Model Sample
      </button>
      {#if onApplyHealedDsl && lineHealResult.hadRepairs}
        <button
          type="button"
          class="svadmin-openui-selfheal__btn is-primary cursor-pointer rounded-[2px] border border-primary bg-card px-2 py-0.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
          data-testid="openui-selfheal-apply"
          onclick={() => onApplyHealedDsl(lineHealResult.program)}
        >
          Commit Healed DSL
        </button>
      {/if}
      <span class="svadmin-openui-selfheal__stat font-mono text-[11px] text-muted-foreground" data-testid="openui-selfheal-frame-label">
        Frame {activeFrame}/{frames.length} · {lineHealResult.repairs.length} line repairs
      </span>
    </div>

    <div class="svadmin-openui-selfheal__themes flex flex-wrap items-center gap-1.5" role="group" aria-label="Multi-theme preview matrix">
      {#each ([
        { id: 'light', label: 'Light' },
        { id: 'dark', label: 'Dark' },
        { id: 'mini', label: 'Mini (24px)' },
      ] as const) as pane (pane.id)}
        <button
          type="button"
          class="svadmin-openui-selfheal__btn cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-xs text-foreground transition-colors aria-pressed:border-primary aria-pressed:font-semibold aria-pressed:text-primary"
          aria-pressed={visibleThemes.includes(pane.id)}
          data-testid="openui-selfheal-theme-toggle-{pane.id}"
          onclick={() => toggleThemePane(pane.id)}
        >
          {pane.label}
        </button>
      {/each}
    </div>
  </div>

  <div class="svadmin-openui-selfheal__diff-grid grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-3">
    <div class="svadmin-openui-selfheal__pane flex min-w-0 flex-col gap-1.5">
      <div class="svadmin-openui-selfheal__title text-xs font-semibold text-muted-foreground">Raw Small-Model Stream Input</div>
      <textarea
        rows={5}
        aria-label="Small-Model Stream Input"
        data-testid="openui-selfheal-raw-input"
        class="svadmin-openui-selfheal__editor m-0 rounded-[4px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] p-2 font-mono text-[11px] text-foreground outline-none focus:border-[var(--ring)] focus:bg-card"
        bind:value={workingSource}
      ></textarea>
    </div>

    <div class="svadmin-openui-selfheal__pane flex min-w-0 flex-col gap-1.5">
      <div class="svadmin-openui-selfheal__title text-xs font-semibold text-muted-foreground">
        In-Flight Line-Edit Repair Diff ({lineHealResult.repairs.length})
      </div>
      {#if lineHealResult.repairs.length === 0}
        <pre class="svadmin-openui-selfheal__code m-0 rounded-[4px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] p-2 font-mono text-[11px] text-foreground" data-testid="openui-selfheal-clean"><code>All streamed lines are valid OpenUI Lang.</code></pre>
      {:else}
        <ul class="svadmin-openui-selfheal__repairs m-0 flex max-h-44 list-none flex-col gap-2 overflow-auto rounded-[4px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] p-2 font-mono text-[11px] text-foreground" data-testid="openui-selfheal-repairs">
          {#each lineHealResult.repairs as rep (rep.lineNumber)}
            <li data-repair-line={rep.lineNumber}>
              <div class="svadmin-openui-selfheal__rules mb-0.5 flex flex-wrap items-center gap-1">
                <strong>L{rep.lineNumber}</strong>
                {#each rep.rules as rule (rule)}
                  <span class="svadmin-openui-selfheal__rule-chip rounded-[2px] border border-border bg-card px-1 text-[10px]">{rule}</span>
                {/each}
              </div>
              <div class="svadmin-openui-selfheal__before text-destructive">- {rep.original}</div>
              <div class="svadmin-openui-selfheal__after text-success">+ {rep.repaired}</div>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </div>

  <div
    class="svadmin-openui-selfheal__matrix grid gap-3"
    style="grid-template-columns: repeat({visibleThemes.length}, minmax(0, 1fr));"
    data-testid="openui-selfheal-theme-matrix"
  >
    {#each visibleThemes as themeMode (themeMode)}
      <div
        class="svadmin-openui-selfheal__theme-card overflow-hidden rounded-[4px] border border-border bg-background text-foreground {themeMode === 'dark' ? 'dark svadmin-theme-dark' : ''}"
        data-theme-preview={themeMode}
        data-color-scheme={themeMode === 'dark' ? 'dark' : 'light'}
        data-size={themeMode === 'mini' ? 'mini' : 'default'}
        data-svadmin-density={themeMode === 'mini' ? 'compact' : 'default'}
      >
        <div class="svadmin-openui-selfheal__theme-head border-b border-border bg-[var(--svadmin-fill-1,var(--muted))] px-2.5 py-1.5 text-[11px] font-semibold">
          {themeMode === 'light' ? 'Light Surface' : themeMode === 'dark' ? 'Dark Surface' : 'Mini 24px High-Density'}
        </div>
        <div class="svadmin-openui-selfheal__theme-body p-2.5">
          <LiveOpenUISurfaceBridge
            dsl={structuralResult.program}
            streaming={isStreamingFrame}
            {catalog}
            {policy}
            {...(dataProvider ? { dataProvider } : {})}
            initialState={paramOverrides}
          />
        </div>
      </div>
    {/each}
  </div>
</div>
