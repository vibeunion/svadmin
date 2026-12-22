import type { AgentEvent } from '@svadmin/core';
import type { AgUiStreamObserver } from './ag-ui.js';

/**
 * 结构化多步推理与并发工具执行 DAG 思维链（ThoughtChain）状态追踪器。
 *
 * 将 AG-UI 的 `STEP_STARTED` / `STEP_FINISHED` 事件与 `@svadmin/core` 的
 * `reasoning` / `tool_call` / `tool_result` / `approval_request` 事件统一聚合为
 * 带耗时统计（`durationMs` / `startedAtMs`）、并行工具扇出拓扑（`parallelGroup` / `parentIds`）、
 * 中断状态（`abort`）与重试计数的可视化 DAG 步骤图。
 */

export type ThoughtChainNodeStatus = 'pending' | 'running' | 'success' | 'error' | 'abort';

export interface ThoughtChainNode {
  readonly key: string;
  readonly title: string;
  readonly description?: string;
  readonly status: ThoughtChainNodeStatus;
  readonly startedAtMs?: number;
  readonly durationMs?: number;
  readonly parentIds?: readonly string[];
  readonly parallelGroup?: string;
  readonly retryCount?: number;
  readonly input?: Record<string, unknown> | string;
  readonly output?: unknown;
  readonly error?: string;
  readonly children?: readonly ThoughtChainNode[];
}

export type ThoughtChainTopologyStage =
  | {
      readonly kind: 'single';
      readonly stageKey: string;
      readonly node: ThoughtChainNode;
    }
  | {
      readonly kind: 'parallel';
      readonly stageKey: string;
      readonly groupId: string;
      readonly parentIds: readonly string[];
      readonly nodes: readonly ThoughtChainNode[];
    };

/**
 * 将扁平步骤列表按 `parallelGroup` 或相同的非空 `parentIds` 扇出依赖聚合为串并联 DAG 拓扑阶段。
 */
export function groupThoughtChainTopology(
  nodes: readonly ThoughtChainNode[],
): readonly ThoughtChainTopologyStage[] {
  if (nodes.length === 0) return [];
  const stages: ThoughtChainTopologyStage[] = [];
  const consumed = new Set<string>();

  const deriveGroupToken = (node: ThoughtChainNode): string | null => {
    if (node.parallelGroup && node.parallelGroup.trim()) {
      return `pg:${node.parallelGroup.trim()}`;
    }
    if (node.parentIds && node.parentIds.length > 0) {
      return `parents:${[...node.parentIds].sort().join(',')}`;
    }
    return null;
  };

  for (let i = 0; i < nodes.length; i += 1) {
    const current = nodes[i];
    if (!current) continue;
    if (consumed.has(current.key)) continue;
    const token = deriveGroupToken(current);
    if (!token) {
      consumed.add(current.key);
      stages.push({ kind: 'single', stageKey: current.key, node: current });
      continue;
    }

    const siblings: ThoughtChainNode[] = [current];
    for (let j = i + 1; j < nodes.length; j += 1) {
      const candidate = nodes[j];
      if (!candidate) continue;
      if (consumed.has(candidate.key)) continue;
      if (deriveGroupToken(candidate) === token) {
        siblings.push(candidate);
      }
    }

    for (const s of siblings) consumed.add(s.key);
    if (siblings.length === 1) {
      stages.push({ kind: 'single', stageKey: current.key, node: current });
    } else {
      const parentSet = new Set<string>();
      for (const s of siblings) {
        for (const pid of s.parentIds ?? []) parentSet.add(pid);
      }
      const groupId = current.parallelGroup?.trim() || `fanout-${siblings[0]?.key ?? current.key}`;
      stages.push({
        kind: 'parallel',
        stageKey: `parallel:${groupId}`,
        groupId,
        parentIds: [...parentSet],
        nodes: siblings,
      });
    }
  }

  return stages;
}

export interface StartThoughtStepMeta {
  readonly description?: string;
  readonly input?: Record<string, unknown> | string;
  readonly parentIds?: readonly string[];
  readonly parallelGroup?: string;
}

export interface CreateThoughtChainTrackerOptions {
  readonly now?: () => number;
  readonly onChange?: (nodes: readonly ThoughtChainNode[]) => void;
}

export interface ThoughtChainTracker {
  startStep: (key: string, title: string, meta?: StartThoughtStepMeta) => void;
  finishStep: (
    key: string,
    outcome?: { readonly output?: unknown; readonly error?: string },
  ) => void;
  abortStep: (key: string, reason?: string) => void;
  abortAllRunning: (reason?: string) => void;
  retryStep: (key: string) => void;
  observeAgentEvent: (event: AgentEvent) => void;
  asAgUiObserver: (delegate?: AgUiStreamObserver) => AgUiStreamObserver;
  getNodes: () => readonly ThoughtChainNode[];
  reset: () => void;
}

export function formatThoughtDuration(durationMs: number | undefined): string {
  if (durationMs === undefined || !Number.isFinite(durationMs) || durationMs < 0) return '';
  if (durationMs < 1000) return `${Math.round(durationMs)} ms`;
  return `${(durationMs / 1000).toFixed(2)} s`;
}

export function createThoughtChainTracker(
  options: CreateThoughtChainTrackerOptions = {},
): ThoughtChainTracker {
  const nowFn = options.now ?? (() => Date.now());
  let nodes: ThoughtChainNode[] = [];
  const startTimes = new Map<string, number>();
  let reasoningCounter = 0;
  let parallelBatchCounter = 0;
  let activeReasoningKey: string | null = null;
  let lastCompletedStepKey: string | null = null;

  function emit(): void {
    options.onChange?.(nodes);
  }

  function startStep(
    key: string,
    title: string,
    meta?: StartThoughtStepMeta,
  ): void {
    const startedAtMs = nowFn();
    startTimes.set(key, startedAtMs);
    const existingIdx = nodes.findIndex((n) => n.key === key);
    const prev = existingIdx >= 0 ? nodes[existingIdx] : undefined;
    const nextNode: ThoughtChainNode = {
      key,
      title,
      status: 'running',
      startedAtMs,
      ...(prev?.retryCount !== undefined ? { retryCount: prev.retryCount } : {}),
      ...(meta?.description !== undefined ? { description: meta.description } : {}),
      ...(meta?.input !== undefined ? { input: meta.input } : {}),
      ...(meta?.parentIds !== undefined
        ? { parentIds: meta.parentIds }
        : prev?.parentIds !== undefined
          ? { parentIds: prev.parentIds }
          : {}),
      ...(meta?.parallelGroup !== undefined
        ? { parallelGroup: meta.parallelGroup }
        : prev?.parallelGroup !== undefined
          ? { parallelGroup: prev.parallelGroup }
          : {}),
    };
    if (existingIdx >= 0) {
      nodes = nodes.map((n, idx) => (idx === existingIdx ? nextNode : n));
    } else {
      nodes = [...nodes, nextNode];
    }
    emit();
  }

  function finishStep(
    key: string,
    outcome?: { readonly output?: unknown; readonly error?: string },
  ): void {
    const started = startTimes.get(key);
    const elapsed = started !== undefined ? Math.max(0, nowFn() - started) : undefined;
    startTimes.delete(key);
    if (!outcome?.error) {
      lastCompletedStepKey = key;
    }

    const existingIdx = nodes.findIndex((n) => n.key === key);
    if (existingIdx < 0) {
      nodes = [
        ...nodes,
        {
          key,
          title: key,
          status: outcome?.error ? 'error' : 'success',
          ...(elapsed !== undefined ? { durationMs: elapsed } : {}),
          ...(outcome?.output !== undefined ? { output: outcome.output } : {}),
          ...(outcome?.error !== undefined ? { error: outcome.error } : {}),
        },
      ];
      emit();
      return;
    }

    nodes = nodes.map((node, idx) => {
      if (idx !== existingIdx) return node;
      const { error: _oldErr, ...rest } = node;
      return {
        ...rest,
        status: outcome?.error ? 'error' : 'success',
        ...(elapsed !== undefined ? { durationMs: elapsed } : {}),
        ...(outcome?.output !== undefined ? { output: outcome.output } : {}),
        ...(outcome?.error !== undefined ? { error: outcome.error } : {}),
      };
    });
    emit();
  }

  function abortStep(key: string, reason?: string): void {
    const started = startTimes.get(key);
    const elapsed = started !== undefined ? Math.max(0, nowFn() - started) : undefined;
    startTimes.delete(key);
    const idx = nodes.findIndex((n) => n.key === key);
    if (idx < 0) return;
    nodes = nodes.map((node, i) =>
      i !== idx
        ? node
        : {
            ...node,
            status: 'abort',
            ...(elapsed !== undefined ? { durationMs: elapsed } : {}),
            ...(reason ? { error: reason } : {}),
          },
    );
    emit();
  }

  function abortAllRunning(reason?: string): void {
    let changed = false;
    const now = nowFn();
    nodes = nodes.map((node) => {
      if (node.status !== 'running' && node.status !== 'pending') return node;
      changed = true;
      const started = startTimes.get(node.key) ?? node.startedAtMs;
      startTimes.delete(node.key);
      const elapsed = started !== undefined ? Math.max(0, now - started) : node.durationMs;
      return {
        ...node,
        status: 'abort',
        ...(elapsed !== undefined ? { durationMs: elapsed } : {}),
        ...(reason ? { error: reason } : {}),
      };
    });
    if (activeReasoningKey) activeReasoningKey = null;
    if (changed) emit();
  }

  function retryStep(key: string): void {
    const idx = nodes.findIndex((n) => n.key === key);
    if (idx < 0) return;
    const startedAtMs = nowFn();
    startTimes.set(key, startedAtMs);
    nodes = nodes.map((node, i) => {
      if (i !== idx) return node;
      const { error: _oldErr, durationMs: _oldDur, ...rest } = node;
      return {
        ...rest,
        status: 'running',
        startedAtMs,
        retryCount: (node.retryCount ?? 0) + 1,
      };
    });
    emit();
  }

  function observeAgentEvent(event: AgentEvent): void {
    switch (event.type) {
      case 'reasoning': {
        if (event.streaming === false) {
          if (activeReasoningKey) {
            finishStep(activeReasoningKey);
            activeReasoningKey = null;
          }
          return;
        }
        if (!activeReasoningKey) {
          reasoningCounter += 1;
          activeReasoningKey = `reasoning-${reasoningCounter}`;
          startStep(activeReasoningKey, 'Reasoning & Planning', {
            description: event.content,
            ...(lastCompletedStepKey ? { parentIds: [lastCompletedStepKey] } : {}),
          });
        } else {
          const curKey = activeReasoningKey;
          nodes = nodes.map((n) =>
            n.key === curKey
              ? { ...n, description: `${n.description ?? ''}${event.content}` }
              : n,
          );
          emit();
        }
        break;
      }
      case 'tool_call': {
        if (activeReasoningKey) {
          finishStep(activeReasoningKey);
          activeReasoningKey = null;
        }
        const key = event.callId ?? `tool:${event.tool}`;
        // 自动识别并发工具调用扇出：若当前已有其它工具节点处于 running 状态，自动归入同一 parallelGroup
        const concurrentTool = nodes.find(
          (n) => n.key !== key && n.status === 'running' && !n.key.startsWith('reasoning-'),
        );
        let assignedGroup: string | undefined;
        if (concurrentTool) {
          const group = concurrentTool.parallelGroup ?? `parallel-batch-${++parallelBatchCounter}`;
          assignedGroup = group;
          if (!concurrentTool.parallelGroup) {
            nodes = nodes.map((n) =>
              n.key === concurrentTool.key ? { ...n, parallelGroup: group } : n,
            );
          }
        }
        startStep(key, `Tool · ${event.tool}`, {
          input: event.args,
          ...(assignedGroup ? { parallelGroup: assignedGroup } : {}),
          ...(lastCompletedStepKey ? { parentIds: [lastCompletedStepKey] } : {}),
        });
        break;
      }
      case 'tool_result': {
        const key = event.callId ?? `tool:${event.tool}`;
        if (event.result.success) {
          finishStep(key, { output: event.result.data });
        } else {
          finishStep(key, { error: event.result.error ?? 'Tool execution failed' });
        }
        break;
      }
      case 'approval_request': {
        startStep(`approval:${event.id}`, `Approval Required · ${event.tool}`, {
          description: event.description,
          input: event.args,
          ...(lastCompletedStepKey ? { parentIds: [lastCompletedStepKey] } : {}),
        });
        break;
      }
      case 'done': {
        if (activeReasoningKey) {
          finishStep(activeReasoningKey);
          activeReasoningKey = null;
        }
        break;
      }
      default:
        break;
    }
  }

  function asAgUiObserver(delegate?: AgUiStreamObserver): AgUiStreamObserver {
    return {
      onStepStarted(step) {
        const key = step.stepId ?? `step:${step.stepName}`;
        startStep(key, step.stepName);
        delegate?.onStepStarted?.(step);
      },
      onStepFinished(step) {
        const key = step.stepId ?? `step:${step.stepName}`;
        finishStep(key, step.error ? { error: step.error } : {});
        delegate?.onStepFinished?.(step);
      },
      onStateSnapshot(snapshot) {
        delegate?.onStateSnapshot?.(snapshot);
      },
      onStateDelta(delta) {
        delegate?.onStateDelta?.(delta);
      },
      onRunError(err) {
        abortAllRunning(err.message);
        delegate?.onRunError?.(err);
      },
      onCustomEvent(name, val) {
        delegate?.onCustomEvent?.(name, val);
      },
    };
  }

  function reset(): void {
    nodes = [];
    startTimes.clear();
    activeReasoningKey = null;
    lastCompletedStepKey = null;
    emit();
  }

  return {
    startStep,
    finishStep,
    abortStep,
    abortAllRunning,
    retryStep,
    observeAgentEvent,
    asAgUiObserver,
    getNodes: () => nodes,
    reset,
  };
}
