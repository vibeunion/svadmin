import type { AgentEvent } from '@svadmin/core';
import type { AgUiStreamObserver } from './ag-ui.js';

/**
 * 结构化多步推理与工具执行思维链（ThoughtChain）状态追踪器。
 *
 * 将 AG-UI 的 `STEP_STARTED` / `STEP_FINISHED` 事件与 `@svadmin/core` 的
 * `reasoning` / `tool_call` / `tool_result` / `approval_request` 事件统一聚合为
 * 带耗时统计（`durationMs`）、嵌套步骤与输入输出载荷检视的可视化步骤树。
 */

export type ThoughtChainNodeStatus = 'pending' | 'running' | 'success' | 'error';

export interface ThoughtChainNode {
  readonly key: string;
  readonly title: string;
  readonly description?: string;
  readonly status: ThoughtChainNodeStatus;
  readonly durationMs?: number;
  readonly input?: Record<string, unknown> | string;
  readonly output?: unknown;
  readonly error?: string;
  readonly children?: readonly ThoughtChainNode[];
}

export interface CreateThoughtChainTrackerOptions {
  readonly now?: () => number;
  readonly onChange?: (nodes: readonly ThoughtChainNode[]) => void;
}

export interface ThoughtChainTracker {
  startStep: (
    key: string,
    title: string,
    meta?: { readonly description?: string; readonly input?: Record<string, unknown> | string },
  ) => void;
  finishStep: (
    key: string,
    outcome?: { readonly output?: unknown; readonly error?: string },
  ) => void;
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
  let activeReasoningKey: string | null = null;

  function emit(): void {
    options.onChange?.(nodes);
  }

  function startStep(
    key: string,
    title: string,
    meta?: { readonly description?: string; readonly input?: Record<string, unknown> | string },
  ): void {
    startTimes.set(key, nowFn());
    const nextNode: ThoughtChainNode = {
      key,
      title,
      status: 'running',
      ...(meta?.description !== undefined ? { description: meta.description } : {}),
      ...(meta?.input !== undefined ? { input: meta.input } : {}),
    };
    const existingIdx = nodes.findIndex((n) => n.key === key);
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
      return {
        ...node,
        status: outcome?.error ? 'error' : 'success',
        ...(elapsed !== undefined ? { durationMs: elapsed } : {}),
        ...(outcome?.output !== undefined ? { output: outcome.output } : {}),
        ...(outcome?.error !== undefined ? { error: outcome.error } : {}),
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
        startStep(key, `Tool · ${event.tool}`, {
          input: event.args,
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
    emit();
  }

  return {
    startStep,
    finishStep,
    observeAgentEvent,
    asAgUiObserver,
    getNodes: () => nodes,
    reset,
  };
}
