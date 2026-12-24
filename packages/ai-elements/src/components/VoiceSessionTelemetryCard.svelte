<script module lang="ts">
  export type VoiceSessionSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'turns'
    | 'actions';

  export type VoiceSessionTransportKind =
    | 'webrtc'
    | 'websocket-pcm'
    | 'sip-trunk';

  export type VoiceSessionState =
    | 'listening'
    | 'speaking'
    | 'thinking'
    | 'interrupted'
    | 'ended';

  export type VoiceNetworkQuality = 'excellent' | 'degraded' | 'poor';

  export interface VoiceTurnLatencyEntry {
    readonly id: string;
    readonly speaker: 'user' | 'assistant';
    readonly transcriptExcerpt?: string | undefined;
    readonly firstAudioByteMs: number;
    readonly durationSeconds: number;
    readonly bargeIn?: boolean | undefined;
  }

  export interface VoiceSessionSummaryInput {
    readonly state: VoiceSessionState;
    readonly rttMs: number;
    readonly jitterMs: number;
    readonly packetLossPercent: number;
    readonly audioDurationSeconds: number;
    readonly bargeInCount?: number | undefined;
    readonly turns?: readonly VoiceTurnLatencyEntry[] | undefined;
  }

  export interface VoiceSessionSummary {
    readonly state: VoiceSessionState;
    readonly rttMs: number;
    readonly jitterMs: number;
    readonly packetLossPercent: number;
    readonly audioDurationSeconds: number;
    readonly turnCount: number;
    readonly bargeInCount: number;
    readonly avgFirstAudioByteMs: number;
    readonly networkQuality: VoiceNetworkQuality;
  }

  export function computeVoiceSessionSummary(
    input: VoiceSessionSummaryInput,
  ): VoiceSessionSummary {
    const rttMs =
      typeof input.rttMs === 'number' && Number.isFinite(input.rttMs)
        ? Math.max(0, Math.round(input.rttMs))
        : 0;
    const jitterMs =
      typeof input.jitterMs === 'number' && Number.isFinite(input.jitterMs)
        ? Math.max(0, Math.round(input.jitterMs))
        : 0;
    const packetLossPercent =
      typeof input.packetLossPercent === 'number' && Number.isFinite(input.packetLossPercent)
        ? Number(Math.max(0, Math.min(100, input.packetLossPercent)).toFixed(2))
        : 0;
    const audioDurationSeconds =
      typeof input.audioDurationSeconds === 'number' && Number.isFinite(input.audioDurationSeconds)
        ? Math.max(0, Math.round(input.audioDurationSeconds))
        : 0;

    const turns = input.turns ?? [];
    let totalFab = 0;
    let derivedBargeIns = 0;
    for (const turn of turns) {
      totalFab += Math.max(0, turn.firstAudioByteMs);
      if (turn.bargeIn === true) derivedBargeIns += 1;
    }

    const bargeInCount =
      typeof input.bargeInCount === 'number' && Number.isFinite(input.bargeInCount)
        ? Math.max(derivedBargeIns, Math.trunc(input.bargeInCount))
        : derivedBargeIns;

    const avgFirstAudioByteMs =
      turns.length > 0 ? Math.round(totalFab / turns.length) : 0;

    const networkQuality: VoiceNetworkQuality =
      packetLossPercent >= 3 || rttMs >= 350 || jitterMs >= 60
        ? 'poor'
        : packetLossPercent >= 1 || rttMs >= 180 || jitterMs >= 30
          ? 'degraded'
          : 'excellent';

    return {
      state: input.state,
      rttMs,
      jitterMs,
      packetLossPercent,
      audioDurationSeconds,
      turnCount: turns.length,
      bargeInCount,
      avgFirstAudioByteMs,
      networkQuality,
    };
  }

  export interface VoiceSessionTelemetryCardProps {
    sessionId?: string | undefined;
    title: string;
    modelId?: string | undefined;
    transport?: VoiceSessionTransportKind | undefined;
    state: VoiceSessionState;
    rttMs: number;
    jitterMs: number;
    packetLossPercent: number;
    audioDurationSeconds: number;
    bargeInCount?: number | undefined;
    muted?: boolean | undefined;
    turns?: readonly VoiceTurnLatencyEntry[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onToggleMute?: ((nextMuted: boolean, sessionId: string | undefined) => void) | undefined;
    onEndSession?: ((sessionId: string | undefined) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<VoiceSessionSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<VoiceSessionSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { ChevronDown, Mic, MicOff, PhoneOff, Radio } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    sessionId,
    title,
    modelId,
    transport = 'webrtc',
    state: sessionState,
    rttMs,
    jitterMs,
    packetLossPercent,
    audioDurationSeconds,
    bargeInCount,
    muted = false,
    turns = [],
    collapsible = true,
    defaultExpanded = true,
    onToggleMute,
    onEndSession,
    classNames,
    styles,
    class: className = '',
    style,
  }: VoiceSessionTelemetryCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<VoiceSessionSemanticSlot>(
      aiContext,
      'VoiceSessionTelemetryCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let speakerFilter = $state<'all' | 'user' | 'assistant' | 'barge-in'>('all');

  const summary = $derived(
    computeVoiceSessionSummary({
      state: sessionState,
      rttMs,
      jitterMs,
      packetLossPercent,
      audioDurationSeconds,
      bargeInCount,
      turns,
    }),
  );

  const visibleTurns = $derived(
    speakerFilter === 'all'
      ? turns
      : speakerFilter === 'barge-in'
        ? turns.filter((t) => t.bargeIn === true)
        : turns.filter((t) => t.speaker === speakerFilter),
  );

  function stateBadgeClass(st: VoiceSessionState): string {
    if (st === 'speaking' || st === 'listening') return 'bg-success/15 text-success';
    if (st === 'thinking') return 'bg-info/15 text-info';
    if (st === 'interrupted') return 'bg-warning/15 text-warning';
    return 'bg-muted text-muted-foreground';
  }

  function stateLabel(st: VoiceSessionState): string {
    if (!isZh) return st;
    if (st === 'listening') return '聆听中';
    if (st === 'speaking') return '播报中';
    if (st === 'thinking') return '推理中';
    if (st === 'interrupted') return '打断接管';
    return '已结束';
  }

  function qualityBadgeClass(q: VoiceNetworkQuality): string {
    if (q === 'excellent') return 'bg-success/15 text-success';
    if (q === 'degraded') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function formatDurationClock(totalSec: number): string {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function handleToggleMute(): void {
    const next = !muted;
    onToggleMute?.(next, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'VoiceSessionTelemetryCard',
      value: next ? 'voice_mute' : 'voice_unmute',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleEndSession(): void {
    onEndSession?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'VoiceSessionTelemetryCard',
      value: 'voice_end_session',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-3.5 text-foreground shadow-xs',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="VoiceSessionTelemetryCard"
  data-slot="voice-session-root"
  data-voice-transport={transport}
  data-voice-state={sessionState}
  data-testid="ai-voice-session-telemetry-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="voice-session-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <Radio
        class={cn(
          'size-4 shrink-0',
          summary.networkQuality === 'poor' ? 'text-destructive' : 'text-primary',
        )}
        aria-hidden="true"
      />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-primary">
          {transport}
        </span>
        {#if modelId}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {modelId}
          </code>
        {/if}
        <span
          data-testid="ai-voice-session-state-badge"
          class={cn(
            'rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
            stateBadgeClass(sessionState),
          )}
        >
          {stateLabel(sessionState)}
        </span>
        <span
          data-testid="ai-voice-network-quality-badge"
          class={cn(
            'rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
            qualityBadgeClass(summary.networkQuality),
          )}
        >
          {summary.networkQuality}
        </span>
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起实时语音遥测卡' : 'Collapse voice session telemetry card')
          : (isZh ? '展开实时语音遥测卡' : 'Expand voice session telemetry card')}
        data-testid="ai-voice-session-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn(
            'size-3.5 transition-transform duration-150',
            !expanded && '-rotate-90',
          )}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  <div
    class={cn(
      'flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums',
      semantic.classes['summary'],
    )}
    style={semantic.styles['summary']}
    data-slot="voice-session-summary"
  >
    <div class="flex flex-wrap items-center gap-2 text-muted-foreground">
      <span>
        RTT <strong class="text-foreground">{summary.rttMs}ms</strong>
      </span>
      <span>
        {isZh ? '抖动' : 'jitter'} <strong class="text-foreground">{summary.jitterMs}ms</strong>
      </span>
      <span>
        {isZh ? '丢包' : 'loss'} <strong class={summary.packetLossPercent >= 1 ? 'text-destructive' : 'text-foreground'}>{summary.packetLossPercent}%</strong>
      </span>
      {#if summary.avgFirstAudioByteMs > 0}
        <span>
          TTFA <strong class="text-foreground">{summary.avgFirstAudioByteMs}ms</strong>
        </span>
      {/if}
    </div>

    <div class="flex flex-wrap items-center gap-1.5 text-muted-foreground">
      <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-[10px]">
        {formatDurationClock(summary.audioDurationSeconds)}
      </span>
      {#if summary.bargeInCount > 0}
        <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold text-warning">
          VAD ×{summary.bargeInCount}
        </span>
      {/if}
    </div>
  </div>

  {#if expanded}
    {#if turns.length > 0}
      <div
        class={cn('flex flex-col gap-2 rounded-[4px] border border-border bg-background p-2.5', semantic.classes['turns'])}
        style={semantic.styles['turns']}
        data-slot="voice-session-turns"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-medium text-muted-foreground">
            {isZh ? '双向语音轮次与首字节延迟' : 'Duplex Turn Latency & VAD Barge-Ins'}
          </span>
          <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '语音轮次筛选' : 'Voice turn filter'}>
            {#each ['all', 'user', 'assistant', 'barge-in'] as fKey (fKey)}
              <button
                type="button"
                role="tab"
                aria-selected={speakerFilter === fKey}
                data-testid="ai-voice-turn-filter-{fKey}"
                class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {speakerFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
                onclick={() => {
                  speakerFilter = fKey as 'all' | 'user' | 'assistant' | 'barge-in';
                }}
              >
                {fKey}
              </button>
            {/each}
          </div>
        </div>

        <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
          {#each visibleTurns as turn (turn.id)}
            <li
              data-testid="ai-voice-turn-{turn.id}"
              class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-muted px-2.5 py-1.5 text-xs"
            >
              <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <code class="font-mono text-[10px] font-semibold uppercase text-foreground">{turn.speaker}</code>
                {#if turn.transcriptExcerpt}
                  <span class="truncate text-muted-foreground">{turn.transcriptExcerpt}</span>
                {/if}
              </div>
              <div class="flex items-center gap-2 font-mono text-[10px] tabular-nums">
                {#if turn.bargeIn}
                  <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-semibold text-warning">BARGE-IN</span>
                {/if}
                <span class="text-muted-foreground">{turn.durationSeconds}s</span>
                <span class="font-semibold text-foreground">{turn.firstAudioByteMs}ms</span>
              </div>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if onToggleMute || (onEndSession && sessionState !== 'ended')}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 pt-0.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="voice-session-actions"
      >
        {#if onToggleMute}
          <button
            type="button"
            aria-pressed={muted}
            data-testid="ai-voice-mute-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onclick={handleToggleMute}
          >
            {#if muted}
              <MicOff class="size-3.5 text-destructive" aria-hidden="true" />
              <span>{isZh ? '取消静音' : 'Unmute Mic'}</span>
            {:else}
              <Mic class="size-3.5" aria-hidden="true" />
              <span>{isZh ? '麦克风静音' : 'Mute Mic'}</span>
            {/if}
          </button>
        {/if}
        {#if onEndSession && sessionState !== 'ended'}
          <button
            type="button"
            data-testid="ai-voice-end-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={handleEndSession}
          >
            <PhoneOff class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '结束语音会话' : 'End Session'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
