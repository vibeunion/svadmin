<script lang="ts">
  import { ChatDialog, createChatSession, type ChatMentionEntityItem } from '@svadmin/ai-elements';
  import { captureGenerativeUIIssues, type DevtoolsCollector } from '@svadmin/devtools';
  import {
    applySurfaceSurgicalPatch,
    createSurfaceCheckpointTimeline,
    type SurfaceCheckpointEntry,
    type SurfacePolicy,
    type SurfaceSpec,
  } from '@svadmin/surface';
  import { SurfaceRenderer, type SurfaceRenderCatalog } from '@svadmin/surface/svelte';
  import { Badge, Button } from '@svadmin/ui';
  import {
    WORKBENCH_SURGICAL_CHAT_SCOPE,
    buildSingleWidgetMiniSurfaceDsl,
    buildSurgicalWidgetContext,
    dispatchWorkbenchSurgicalDraft,
    parseInlineMiniSurfaceDsl,
    resolveSurgicalPatchFromPrompt,
  } from './workbench-surgical.js';

  type SurfaceCheckpointTimeline = ReturnType<typeof createSurfaceCheckpointTimeline>;

  interface Props {
    spec: SurfaceSpec | null;
    policy: SurfacePolicy;
    catalog: SurfaceRenderCatalog;
    collector: DevtoolsCollector;
    isZh: boolean;
    locale: string;
    selectedWidgetId: string | null;
    onApplySurgicalSpec: (nextSpec: SurfaceSpec, bannerText: string) => void;
    onDiagnosticsUpdated: () => void;
  }

  let {
    spec,
    policy,
    catalog,
    collector,
    isZh,
    locale,
    selectedWidgetId,
    onApplySurgicalSpec,
    onDiagnosticsUpdated,
  }: Props = $props();

  let timeline = $state.raw<SurfaceCheckpointTimeline | null>(null);
  let checkpoints = $state.raw<readonly SurfaceCheckpointEntry[]>([]);
  let activeCheckpointId = $state('cp-0');
  let baselineSurfaceKey = '';

  $effect(() => {
    if (!spec) {
      timeline = null;
      checkpoints = [];
      activeCheckpointId = 'cp-0';
      baselineSurfaceKey = '';
      return;
    }
    const nextKey = `${spec.surfaceId}::${spec.widgets.length}`;
    if (!timeline || baselineSurfaceKey !== nextKey) {
      baselineSurfaceKey = nextKey;
      const created = createSurfaceCheckpointTimeline(spec, 'cp-0: Baseline');
      timeline = created;
      checkpoints = created.checkpoints;
      activeCheckpointId = 'cp-0';
    }
  });

  const activeTargetId = $derived(
    selectedWidgetId ??
      spec?.widgets.find((w) => w.type.includes('chart'))?.id ??
      spec?.widgets[0]?.id ??
      null,
  );

  const slicedWidgetContext = $derived.by(() => {
    if (!spec || !activeTargetId) return '';
    const packet = buildSurgicalWidgetContext(spec, activeTargetId);
    return packet ? JSON.stringify(packet, null, 2) : '';
  });

  const widgetMentionItems = $derived.by((): readonly ChatMentionEntityItem[] => {
    if (!spec) return [];
    return spec.widgets.map((w) => ({
      id: `widget:${w.id}`,
      label: `widget:${w.id}`,
      category: w.type,
      description:
        typeof w.props['title'] === 'string'
          ? w.props['title']
          : typeof w.props['label'] === 'string'
            ? w.props['label']
            : w.id,
    }));
  });

  function sleep(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolvePromise) => {
      const timer = setTimeout(resolvePromise, ms);
      signal?.addEventListener('abort', () => {
        clearTimeout(timer);
        resolvePromise();
      }, { once: true });
    });
  }

  const surgicalSession = createChatSession({
    maxStreamRetries: 0,
    provider: {
      sendMessage(history, options) {
        const lastUser = [...history].reverse().find((m) => m.role === 'user');
        const promptText =
          lastUser?.parts.find((p): p is { type: 'text'; text: string } => p.type === 'text')?.text ?? '';

        return (async function* () {
          if (!spec) {
            yield isZh
              ? '当前尚无可编辑的有效 Surface 画布，请先完成流式生成或修复提案。'
              : 'No active validated Surface canvas to patch yet.';
            return;
          }

          const plan = resolveSurgicalPatchFromPrompt(spec, promptText, activeTargetId, catalog);
          if (!plan) {
            yield isZh
              ? '未识别到目标组件，请先点击画布上的 `@widget:<id>` 徽标拾取目标。'
              : 'No target widget resolved; click an `@widget:<id>` badge on the canvas first.';
            return;
          }

          yield isZh
            ? `正在针对 \`@widget:${plan.targetWidgetId}\` 构建 O(1) 切片上下文并校验 RBAC 策略…\n\n`
            : `Slicing O(1) context for \`@widget:${plan.targetWidgetId}\` and verifying RBAC policy…\n\n`;
          await sleep(60, options?.signal);

          const patchRes = applySurfaceSurgicalPatch({
            baseSpec: spec,
            catalog,
            policy,
            patch: plan.patch,
          });

          if (!patchRes.ok) {
            captureGenerativeUIIssues(patchRes.issues, {
              collector,
              format: 'surface-json',
            });
            onDiagnosticsUpdated();
            const issueDetail = patchRes.issues.map((i) => `${i.code}: ${i.message}`).join('; ');
            yield isZh
              ? `Fail-Closed 策略拦截：局部补丁未通过 \`SurfacePolicy\` 校验（${issueDetail}），原画布保持不变。`
              : `Fail-Closed Policy Guard blocked surgical patch (${issueDetail}); active canvas preserved.`;
            return;
          }

          if (timeline) {
            const cp = timeline.commit(
              patchRes.spec,
              `@widget:${plan.targetWidgetId} -> ${plan.patch.nextType ?? 'props'}`,
              plan.targetWidgetId,
            );
            checkpoints = timeline.checkpoints;
            activeCheckpointId = cp.id;
          }

          onApplySurgicalSpec(
            patchRes.spec,
            isZh ? plan.summaryZh : plan.summaryEn,
          );

          const miniDsl = buildSingleWidgetMiniSurfaceDsl(
            patchRes.spec,
            plan.targetWidgetId,
            catalog,
          );

          yield isZh ? `${plan.summaryZh}\n\n` : `${plan.summaryEn}\n\n`;
          await sleep(45, options?.signal);
          if (miniDsl) {
            yield `\`\`\`surface-dsl\n${miniDsl}\n\`\`\`\n`;
          }
        })();
      },
    },
  });

  function handleRollbackToBaseline(): void {
    if (!timeline) return;
    const restored = timeline.rollbackTo('cp-0');
    if (restored) {
      activeCheckpointId = restored.id;
      onApplySurgicalSpec(
        restored.spec,
        isZh ? '已按检查点时间轴无损回退至 cp-0 初始画布状态。' : 'Rolled back canvas to checkpoint cp-0.',
      );
    }
  }

  function handleMergeInlineSurface(payload: { readonly dsl: string; readonly messageId: string }): void {
    if (!spec) return;
    const miniSpec = parseInlineMiniSurfaceDsl(payload.dsl, catalog, policy, collector);
    const miniWidget = miniSpec?.widgets[0];
    if (!miniWidget) return;

    const merged = applySurfaceSurgicalPatch({
      baseSpec: spec,
      catalog,
      policy,
      patch: {
        targetWidgetId: miniWidget.id,
        nextType: miniWidget.type,
        props: miniWidget.props,
        ...(miniWidget.binding !== undefined ? { binding: miniWidget.binding } : {}),
      },
    });
    if (merged.ok) {
      if (timeline) {
        const cp = timeline.commit(
          merged.spec,
          `Merged inline @widget:${miniWidget.id}`,
          miniWidget.id,
        );
        checkpoints = timeline.checkpoints;
        activeCheckpointId = cp.id;
      }
      onApplySurgicalSpec(
        merged.spec,
        isZh
          ? `已从对话消息 (${payload.messageId}) 一键合并 @widget:${miniWidget.id} 至主画布。`
          : `Merged inline @widget:${miniWidget.id} from chat into main canvas.`,
      );
    }
  }
</script>

{#snippet inlineMiniSurface({ dsl }: { readonly dsl: string; readonly complete: boolean; readonly streaming: boolean })}
  {@const previewSpec = parseInlineMiniSurfaceDsl(dsl, catalog, policy, collector)}
  {#if previewSpec}
    <SurfaceRenderer
      spec={previewSpec}
      {policy}
      {catalog}
      scopeKey="workbench:chat-inline-mini"
      {locale}
    />
  {:else}
    <pre class="text-[11px] font-mono overflow-x-auto p-2 bg-muted/30 rounded">{dsl}</pre>
  {/if}
{/snippet}

<section
  class="workbench-surgical-card"
  aria-label={isZh ? 'Point-and-Ask @widget 对话局部增量改图工作流' : 'Point-and-Ask @widget Surgical Chat Workflow'}
  data-testid="workbench-surgical-panel"
>
  <div class="workbench-surgical-head">
    <div>
      <strong>
        {isZh
          ? 'Point-and-Ask (@widget:<id>) 对话局部增量 Patch 与检查点回退闭环'
          : 'Point-and-Ask (@widget:<id>) ChatDialog Surgical Patch & Checkpoint Loop'}
      </strong>
      <p class="workbench-surgical-desc">
        {isZh
          ? '点击画布任一组件的 @widget:<id> 徽标自动唤起 ChatDialog 并预填指令；发送后仅针对目标节点执行流式局部增量 Patch（同时输出内联 Mini-Surface 预览与检查点快照）。'
          : 'Click any @widget:<id> badge on SurfaceRenderer to open ChatDialog with a prefilled prompt, streaming a Fail-Closed surgical patch and checkpoint.'}
      </p>
    </div>

    <div class="workbench-surgical-toolbar">
      <Badge variant="secondary" data-testid="workbench-checkpoint-badge">
        {`${activeCheckpointId} (${checkpoints.length} rev)`}
      </Badge>
      {#if activeTargetId}
        <Button
          size="sm"
          variant="outline"
          data-testid="workbench-surgical-prefill-line"
          onclick={() =>
            dispatchWorkbenchSurgicalDraft(
              isZh
                ? `@widget:${activeTargetId} 升级为折线趋势图并展示数据节点`
                : `@widget:${activeTargetId} Upgrade to LineChart with data dots`,
              false,
            )}
        >
          {isZh ? `预填 @widget:${activeTargetId} -> 折线图` : `Prefill @widget:${activeTargetId} -> LineChart`}
        </Button>
        <Button
          size="sm"
          variant="outline"
          data-testid="workbench-surgical-prefill-donut"
          onclick={() =>
            dispatchWorkbenchSurgicalDraft(
              isZh
                ? `@widget:${activeTargetId} 切换为柱状对比图`
                : `@widget:${activeTargetId} Switch back to BarChart comparison`,
              false,
            )}
        >
          {isZh ? '预填 -> 柱状对比图' : 'Prefill -> BarChart'}
        </Button>
      {/if}
      <Button
        size="sm"
        variant="ghost"
        disabled={activeCheckpointId === 'cp-0' || !timeline}
        data-testid="workbench-surgical-rollback-btn"
        onclick={handleRollbackToBaseline}
      >
        {isZh ? '回退至 cp-0' : 'Rollback cp-0'}
      </Button>

      <ChatDialog
        docked
        scope={WORKBENCH_SURGICAL_CHAT_SCOPE}
        session={surgicalSession}
        mentionItems={widgetMentionItems}
        surfaceCanvas={inlineMiniSurface}
        onMergeInlineSurface={handleMergeInlineSurface}
      />
    </div>
  </div>

  {#if slicedWidgetContext}
    <details class="workbench-surgical-details svadmin-collapsible">
      <summary>
        {isZh
          ? `查看 @widget:${activeTargetId} 的 O(1) 局部切片上下文 (buildSurgicalWidgetContext)`
          : `Inspect O(1) Sliced Context for @widget:${activeTargetId}`}
      </summary>
      <pre class="workbench-surgical-pre" data-testid="workbench-surgical-context">{slicedWidgetContext}</pre>
    </details>
  {/if}
</section>

<style>
  .workbench-surgical-card {
    margin-bottom: 1rem;
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--card);
  }
  .workbench-surgical-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
  }
  .workbench-surgical-desc {
    margin: 0.25rem 0 0;
    color: var(--muted-foreground);
    font-size: 0.8125rem;
    line-height: 1.45;
    max-width: 54rem;
  }
  .workbench-surgical-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .workbench-surgical-details {
    margin-top: 0.625rem;
    font-size: 0.8125rem;
  }
  .workbench-surgical-details summary {
    cursor: pointer;
    color: var(--primary);
  }
  .workbench-surgical-pre {
    margin: 0.5rem 0 0;
    padding: 0.625rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--background);
    font-size: 0.75rem;
    line-height: 1.45;
    overflow-x: auto;
    white-space: pre-wrap;
  }
</style>
