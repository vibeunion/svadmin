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

<div class="svadmin-openui-selfheal" data-testid="openui-self-heal-playground">
  <div class="svadmin-openui-selfheal__toolbar">
    <div class="svadmin-openui-selfheal__controls">
      <button
        type="button"
        class="svadmin-openui-selfheal__btn"
        data-testid="openui-selfheal-play"
        onclick={togglePlayback}
      >
        {playing ? 'Pause' : 'Play Frames'}
      </button>
      <button
        type="button"
        class="svadmin-openui-selfheal__btn"
        data-testid="openui-selfheal-step"
        disabled={activeFrame >= frames.length}
        onclick={() => { stopPlayback(); frameIndex = Math.min(frames.length, activeFrame + 1); }}
      >
        Step +1
      </button>
      <button
        type="button"
        class="svadmin-openui-selfheal__btn"
        data-testid="openui-selfheal-load-fault"
        onclick={() => { stopPlayback(); workingSource = SMALL_MODEL_FAULT_PRESET; frameIndex = frames.length; }}
      >
        Load Small-Model Sample
      </button>
      {#if onApplyHealedDsl && lineHealResult.hadRepairs}
        <button
          type="button"
          class="svadmin-openui-selfheal__btn is-primary"
          data-testid="openui-selfheal-apply"
          onclick={() => onApplyHealedDsl(lineHealResult.program)}
        >
          Commit Healed DSL
        </button>
      {/if}
      <span class="svadmin-openui-selfheal__stat" data-testid="openui-selfheal-frame-label">
        Frame {activeFrame}/{frames.length} · {lineHealResult.repairs.length} line repairs
      </span>
    </div>

    <div class="svadmin-openui-selfheal__themes" role="group" aria-label="Multi-theme preview matrix">
      {#each ([
        { id: 'light', label: 'Light' },
        { id: 'dark', label: 'Dark' },
        { id: 'mini', label: 'Mini (24px)' },
      ] as const) as pane (pane.id)}
        <button
          type="button"
          class="svadmin-openui-selfheal__btn"
          aria-pressed={visibleThemes.includes(pane.id)}
          data-testid="openui-selfheal-theme-toggle-{pane.id}"
          onclick={() => toggleThemePane(pane.id)}
        >
          {pane.label}
        </button>
      {/each}
    </div>
  </div>

  <div class="svadmin-openui-selfheal__diff-grid">
    <div class="svadmin-openui-selfheal__pane">
      <div class="svadmin-openui-selfheal__title">Raw Small-Model Stream Input</div>
      <textarea
        rows={5}
        aria-label="Small-Model Stream Input"
        data-testid="openui-selfheal-raw-input"
        class="svadmin-openui-selfheal__editor"
        bind:value={workingSource}
      ></textarea>
    </div>

    <div class="svadmin-openui-selfheal__pane">
      <div class="svadmin-openui-selfheal__title">
        In-Flight Line-Edit Repair Diff ({lineHealResult.repairs.length})
      </div>
      {#if lineHealResult.repairs.length === 0}
        <pre class="svadmin-openui-selfheal__code" data-testid="openui-selfheal-clean"><code>All streamed lines are valid OpenUI Lang.</code></pre>
      {:else}
        <ul class="svadmin-openui-selfheal__repairs" data-testid="openui-selfheal-repairs">
          {#each lineHealResult.repairs as rep (rep.lineNumber)}
            <li data-repair-line={rep.lineNumber}>
              <div class="svadmin-openui-selfheal__rules">
                <strong>L{rep.lineNumber}</strong>
                {#each rep.rules as rule (rule)}
                  <span class="svadmin-openui-selfheal__rule-chip">{rule}</span>
                {/each}
              </div>
              <div class="svadmin-openui-selfheal__before">- {rep.original}</div>
              <div class="svadmin-openui-selfheal__after">+ {rep.repaired}</div>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </div>

  <div
    class="svadmin-openui-selfheal__matrix"
    style="grid-template-columns: repeat({visibleThemes.length}, minmax(0, 1fr));"
    data-testid="openui-selfheal-theme-matrix"
  >
    {#each visibleThemes as themeMode (themeMode)}
      <div
        class="svadmin-openui-selfheal__theme-card {themeMode === 'dark' ? 'dark svadmin-theme-dark' : ''}"
        data-theme-preview={themeMode}
        data-color-scheme={themeMode === 'dark' ? 'dark' : 'light'}
        data-size={themeMode === 'mini' ? 'mini' : 'default'}
        data-svadmin-density={themeMode === 'mini' ? 'compact' : 'default'}
      >
        <div class="svadmin-openui-selfheal__theme-head">
          {themeMode === 'light' ? 'Light Surface' : themeMode === 'dark' ? 'Dark Surface' : 'Mini 24px High-Density'}
        </div>
        <div class="svadmin-openui-selfheal__theme-body">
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

<style>
  .svadmin-openui-selfheal { display: flex; flex-direction: column; gap: 0.75rem; }
  .svadmin-openui-selfheal__toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .svadmin-openui-selfheal__controls, .svadmin-openui-selfheal__themes { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem; }
  .svadmin-openui-selfheal__btn { padding: 0.2rem 0.5rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--card); color: var(--foreground); font-size: 0.75rem; cursor: pointer; }
  .svadmin-openui-selfheal__btn[aria-pressed='true'], .svadmin-openui-selfheal__btn.is-primary { border-color: var(--primary); color: var(--primary); font-weight: 600; }
  .svadmin-openui-selfheal__stat { color: var(--muted-foreground); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.6875rem; }
  .svadmin-openui-selfheal__diff-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 0.75rem; }
  .svadmin-openui-selfheal__pane { display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
  .svadmin-openui-selfheal__title { font-weight: 600; color: var(--muted-foreground); }
  .svadmin-openui-selfheal__editor, .svadmin-openui-selfheal__code, .svadmin-openui-selfheal__repairs { margin: 0; padding: 0.5rem; border: 1px solid var(--border); border-radius: 0.375rem; background: var(--muted); color: var(--foreground); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.6875rem; }
  .svadmin-openui-selfheal__repairs { list-style: none; max-height: 11rem; overflow: auto; display: flex; flex-direction: column; gap: 0.5rem; }
  .svadmin-openui-selfheal__rules { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; margin-bottom: 0.125rem; }
  .svadmin-openui-selfheal__rule-chip { padding: 0 0.3rem; border-radius: 0.2rem; background: var(--card); border: 1px solid var(--border); font-size: 0.625rem; }
  .svadmin-openui-selfheal__before { color: var(--destructive, #dc2626); }
  .svadmin-openui-selfheal__after { color: var(--success, #16a34a); }
  .svadmin-openui-selfheal__matrix { display: grid; gap: 0.75rem; }
  .svadmin-openui-selfheal__theme-card { border: 1px solid var(--border); border-radius: 0.375rem; background: var(--background, var(--card)); color: var(--foreground); overflow: hidden; }
  .svadmin-openui-selfheal__theme-card.dark { --background: #17171A; --card: #232324; --popover: #373739; --foreground: #E6E6E6; --muted: #2A2A2B; --muted-foreground: #B3B3B3; --border: #333335; background: #17171A; color: #E6E6E6; }
  .svadmin-openui-selfheal__theme-head { padding: 0.35rem 0.625rem; border-bottom: 1px solid var(--border); font-size: 0.6875rem; font-weight: 600; background: var(--muted); }
  .svadmin-openui-selfheal__theme-body { padding: 0.625rem; }
</style>
