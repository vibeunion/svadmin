import type { ChatMessage } from '@svadmin/core';
import type { AgUiEvent, AgUiStreamObserver } from './ag-ui.js';

/**
 * 面向长耗时多步 Agent 任务的 Svelte 5 Runes 状态编排器。
 *
 * 将 AG-UI 步骤与状态帧（`STEP_STARTED`、`STEP_FINISHED`、`STATE_SNAPSHOT`、`STATE_DELTA`、`RUN_ERROR`）
 * 与 `@svadmin/ai-elements` 的 `Plan` / `Task` / `Queue` / `Checkpoint` 原语联动，支持：
 * - 执行前计划确认门禁（`requireApproval` -> `approvePlan` / `rejectPlan`）；
 * - 步骤级耗时追踪与失败重试（`retryStep`）；
 * - 一键检查点快照与回滚（`createCheckpoint` / `restoreCheckpoint` 同时恢复对话历史与业务状态快照）。
 */

export type AgentOrchestratorStatus =
  | 'idle'
  | 'awaiting_plan_approval'
  | 'running'
  | 'failed'
  | 'completed';

export type OrchestratedStepStatus = 'pending' | 'in_progress' | 'completed' | 'failed';

export interface OrchestratedTaskStep {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly status: OrchestratedStepStatus;
  readonly error?: string;
  readonly startedAt?: number;
  readonly finishedAt?: number;
  readonly retryCount: number;
}

export interface AgentTaskCheckpoint {
  readonly id: string;
  readonly label: string;
  readonly createdAt: number;
  readonly stepId?: string;
  readonly messages: readonly ChatMessage[];
  readonly stateSnapshot: Readonly<Record<string, unknown>>;
}

export interface AgentPlanInputStep {
  readonly id?: string;
  readonly title: string;
  readonly description?: string;
}

export interface CreateAgentTaskOrchestratorOptions {
  readonly initialPlan?: {
    readonly title: string;
    readonly steps: readonly AgentPlanInputStep[];
    readonly requireApproval?: boolean;
  };
  readonly initialState?: Readonly<Record<string, unknown>>;
  /** 读取当前线程消息历史以写入 Checkpoint 快照。 */
  readonly getMessages?: () => readonly ChatMessage[];
  /** 回滚 Checkpoint 时恢复宿主会话消息历史。 */
  readonly onRestoreMessages?: (messages: readonly ChatMessage[]) => void;
  /** 回滚 Checkpoint 时通知宿主恢复外部状态快照。 */
  readonly onRestoreState?: (snapshot: Readonly<Record<string, unknown>>) => void;
  /** 用户触发单步重试时的异步钩子。 */
  readonly onRetryStep?: (step: OrchestratedTaskStep) => void | Promise<void>;
}

export interface AgentTaskOrchestrator {
  readonly planTitle: string;
  readonly planApproved: boolean;
  readonly status: AgentOrchestratorStatus;
  readonly steps: readonly OrchestratedTaskStep[];
  readonly checkpoints: readonly AgentTaskCheckpoint[];
  readonly stateSnapshot: Readonly<Record<string, unknown>>;
  readonly activeStepId: string | null;
  readonly lastError: string | null;
  readonly agUiObserver: AgUiStreamObserver;
  setPlan(plan: {
    readonly title: string;
    readonly steps: readonly AgentPlanInputStep[];
    readonly requireApproval?: boolean;
  }): void;
  approvePlan(): boolean;
  rejectPlan(reason?: string): void;
  startStep(stepIdOrTitle: string): OrchestratedTaskStep;
  completeStep(stepIdOrTitle: string): void;
  failStep(stepIdOrTitle: string, errorMessage: string): void;
  retryStep(stepId: string): Promise<boolean>;
  updateStateSnapshot(next: Readonly<Record<string, unknown>>): void;
  createCheckpoint(label: string, stepId?: string): AgentTaskCheckpoint;
  restoreCheckpoint(checkpointId: string, options?: { readonly pruneFutureCheckpoints?: boolean }): boolean;
  ingestAgUiEvent(event: AgUiEvent): void;
  reset(): void;
}

const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

function clonePlainObject(input: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (UNSAFE_KEYS.has(k)) continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = clonePlainObject(v as Record<string, unknown>);
    } else if (Array.isArray(v)) {
      out[k] = v.map((item) =>
        item && typeof item === 'object' && !Array.isArray(item)
          ? clonePlainObject(item as Record<string, unknown>)
          : item,
      );
    } else {
      out[k] = v;
    }
  }
  return out;
}

function cloneMessages(messages: readonly ChatMessage[]): ChatMessage[] {
  return messages.map((msg) => ({
    ...msg,
    parts: msg.parts.map((part) => ({ ...part })),
    ...(msg.attachments ? { attachments: msg.attachments.map((att) => ({ ...att })) } : {}),
  }));
}

export function createAgentTaskOrchestrator(
  options: CreateAgentTaskOrchestratorOptions = {},
): AgentTaskOrchestrator {
  let seq = 1;
  const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${seq++}`;

  function normalizePlanSteps(rawSteps: readonly AgentPlanInputStep[]): OrchestratedTaskStep[] {
    return rawSteps.map((step, idx) => ({
      id: step.id ?? `step-${idx + 1}`,
      title: step.title,
      ...(step.description !== undefined ? { description: step.description } : {}),
      status: 'pending',
      retryCount: 0,
    }));
  }

  let planTitle = $state<string>(options.initialPlan?.title ?? '');
  let planApproved = $state<boolean>(options.initialPlan ? !options.initialPlan.requireApproval : true);
  let status = $state<AgentOrchestratorStatus>(
    options.initialPlan?.requireApproval ? 'awaiting_plan_approval' : 'idle',
  );
  let steps = $state<OrchestratedTaskStep[]>(
    options.initialPlan ? normalizePlanSteps(options.initialPlan.steps) : [],
  );
  let checkpoints = $state<AgentTaskCheckpoint[]>([]);
  let stateSnapshot = $state<Record<string, unknown>>(
    options.initialState ? clonePlainObject(options.initialState) : {},
  );
  let activeStepId = $state<string | null>(null);
  let lastError = $state<string | null>(null);

  function recomputeOverallStatus(nextSteps: readonly OrchestratedTaskStep[]): void {
    if (nextSteps.some((s) => s.status === 'failed')) {
      status = 'failed';
      return;
    }
    if (nextSteps.some((s) => s.status === 'in_progress')) {
      status = 'running';
      return;
    }
    if (nextSteps.length > 0 && nextSteps.every((s) => s.status === 'completed')) {
      status = 'completed';
      activeStepId = null;
      return;
    }
    if (!planApproved) {
      status = 'awaiting_plan_approval';
    }
  }

  function findOrAppendStep(stepIdOrTitle: string): OrchestratedTaskStep {
    const existing = steps.find((s) => s.id === stepIdOrTitle || s.title === stepIdOrTitle);
    if (existing) return existing;
    const created: OrchestratedTaskStep = {
      id: stepIdOrTitle,
      title: stepIdOrTitle,
      status: 'pending',
      retryCount: 0,
    };
    steps = [...steps, created];
    return created;
  }

  function startStep(stepIdOrTitle: string): OrchestratedTaskStep {
    const target = findOrAppendStep(stepIdOrTitle);
    const now = Date.now();
    let updatedTarget: OrchestratedTaskStep = target;
    steps = steps.map((step) => {
      if (step.id !== target.id) return step;
      const { error: _prevErr, finishedAt: _prevFin, ...rest } = step;
      updatedTarget = {
        ...rest,
        status: 'in_progress',
        startedAt: now,
      };
      return updatedTarget;
    });
    activeStepId = target.id;
    lastError = null;
    status = 'running';
    return updatedTarget;
  }

  function completeStep(stepIdOrTitle: string): void {
    const target = steps.find((s) => s.id === stepIdOrTitle || s.title === stepIdOrTitle);
    if (!target) return;
    const now = Date.now();
    const nextSteps = steps.map((step) =>
      step.id === target.id
        ? { ...step, status: 'completed' as const, finishedAt: now }
        : step,
    );
    steps = nextSteps;
    if (activeStepId === target.id) {
      activeStepId = nextSteps.find((s) => s.status === 'in_progress')?.id ?? null;
    }
    recomputeOverallStatus(nextSteps);
  }

  function failStep(stepIdOrTitle: string, errorMessage: string): void {
    const target = findOrAppendStep(stepIdOrTitle);
    const now = Date.now();
    const nextSteps = steps.map((step) =>
      step.id === target.id
        ? { ...step, status: 'failed' as const, error: errorMessage, finishedAt: now }
        : step,
    );
    steps = nextSteps;
    if (activeStepId === target.id) activeStepId = null;
    lastError = errorMessage;
    status = 'failed';
  }

  async function retryStep(stepId: string): Promise<boolean> {
    const target = steps.find((s) => s.id === stepId);
    if (!target || target.status !== 'failed') return false;
    const now = Date.now();
    let retriedStep: OrchestratedTaskStep | undefined;
    steps = steps.map((step) => {
      if (step.id !== stepId) return step;
      const { error: _err, finishedAt: _fin, ...rest } = step;
      retriedStep = {
        ...rest,
        status: 'in_progress',
        startedAt: now,
        retryCount: step.retryCount + 1,
      };
      return retriedStep;
    });
    activeStepId = stepId;
    lastError = null;
    status = 'running';
    if (retriedStep && options.onRetryStep) {
      try {
        await options.onRetryStep(retriedStep);
      } catch (err) {
        failStep(stepId, err instanceof Error ? err.message : String(err));
        return false;
      }
    }
    return true;
  }

  function updateStateSnapshot(next: Readonly<Record<string, unknown>>): void {
    stateSnapshot = clonePlainObject(next);
  }

  function applyStateDelta(delta: readonly Record<string, unknown>[]): void {
    const draft = clonePlainObject(stateSnapshot);
    for (const op of delta) {
      const action = op['op'];
      const rawPath = typeof op['path'] === 'string' ? op['path'] : '';
      const key = rawPath.startsWith('/') ? rawPath.slice(1) : rawPath;
      if (!key || key.includes('/') || UNSAFE_KEYS.has(key)) continue;
      if (action === 'add' || action === 'replace') {
        draft[key] = op['value'];
      } else if (action === 'remove') {
        const filtered: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(draft)) {
          if (k !== key) filtered[k] = v;
        }
        stateSnapshot = filtered;
        continue;
      }
    }
    stateSnapshot = draft;
  }

  function createCheckpoint(label: string, stepId?: string): AgentTaskCheckpoint {
    const cp: AgentTaskCheckpoint = {
      id: nextId('cp'),
      label,
      createdAt: Date.now(),
      ...(stepId !== undefined ? { stepId } : activeStepId ? { stepId: activeStepId } : {}),
      messages: cloneMessages(options.getMessages?.() ?? []),
      stateSnapshot: clonePlainObject(stateSnapshot),
    };
    checkpoints = [...checkpoints, cp];
    return cp;
  }

  function restoreCheckpoint(
    checkpointId: string,
    restoreOpts: { readonly pruneFutureCheckpoints?: boolean } = {},
  ): boolean {
    const cpIndex = checkpoints.findIndex((c) => c.id === checkpointId);
    if (cpIndex < 0) return false;
    const cp = checkpoints[cpIndex];
    if (!cp) return false;

    stateSnapshot = clonePlainObject(cp.stateSnapshot);
    const restoredMessages = cloneMessages(cp.messages);
    options.onRestoreState?.(clonePlainObject(cp.stateSnapshot));
    options.onRestoreMessages?.(restoredMessages);

    const anchorIdx = cp.stepId ? steps.findIndex((s) => s.id === cp.stepId) : -1;
    const nextSteps = steps.map((step, idx) => {
      const startedAfter =
        anchorIdx >= 0
          ? idx > anchorIdx
          : step.startedAt !== undefined && step.startedAt > cp.createdAt;
      if (!startedAfter && step.status !== 'failed') return step;
      const { error: _e, startedAt: _st, finishedAt: _fin, ...clean } = step;
      return { ...clean, status: 'pending' as const };
    });
    steps = nextSteps;
    activeStepId = null;
    lastError = null;
    if (restoreOpts.pruneFutureCheckpoints !== false) {
      checkpoints = checkpoints.slice(0, cpIndex + 1);
    }
    status = nextSteps.every((s) => s.status === 'completed') && nextSteps.length > 0 ? 'completed' : 'idle';
    return true;
  }

  const agUiObserver: AgUiStreamObserver = {
    onStepStarted(step) {
      startStep(step.stepId ?? step.stepName);
    },
    onStepFinished(step) {
      const key = step.stepId ?? step.stepName;
      if (step.error) {
        failStep(key, step.error);
      } else {
        completeStep(key);
      }
    },
    onStateSnapshot(snapshot) {
      updateStateSnapshot(snapshot);
    },
    onStateDelta(delta) {
      applyStateDelta(delta);
    },
    onRunError(err) {
      const formatted = err.code ? `[${err.code}] ${err.message}` : err.message;
      if (activeStepId) {
        failStep(activeStepId, formatted);
      } else {
        lastError = formatted;
        status = 'failed';
      }
    },
    onCustomEvent(name, value) {
      if (name === 'svadmin:checkpoint' && value && typeof value === 'object') {
        const payload = value as { label?: unknown; stepId?: unknown };
        if (typeof payload.label === 'string' && payload.label.trim()) {
          createCheckpoint(
            payload.label.trim(),
            typeof payload.stepId === 'string' ? payload.stepId : undefined,
          );
        }
      } else if (name === 'svadmin:plan' && value && typeof value === 'object') {
        const payload = value as {
          title?: unknown;
          requireApproval?: unknown;
          steps?: unknown;
        };
        if (typeof payload.title === 'string' && Array.isArray(payload.steps)) {
          const parsedSteps: AgentPlanInputStep[] = payload.steps
            .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
            .filter((item) => typeof item['title'] === 'string')
            .map((item) => ({
              title: item['title'] as string,
              ...(typeof item['id'] === 'string' ? { id: item['id'] } : {}),
              ...(typeof item['description'] === 'string' ? { description: item['description'] } : {}),
            }));
          setPlan({
            title: payload.title,
            steps: parsedSteps,
            ...(typeof payload.requireApproval === 'boolean' ? { requireApproval: payload.requireApproval } : {}),
          });
        }
      }
    },
  };

  function setPlan(plan: {
    readonly title: string;
    readonly steps: readonly AgentPlanInputStep[];
    readonly requireApproval?: boolean;
  }): void {
    planTitle = plan.title;
    steps = normalizePlanSteps(plan.steps);
    planApproved = !plan.requireApproval;
    activeStepId = null;
    lastError = null;
    status = plan.requireApproval ? 'awaiting_plan_approval' : 'idle';
  }

  function approvePlan(): boolean {
    if (planApproved) return false;
    planApproved = true;
    if (status === 'awaiting_plan_approval') {
      status = 'idle';
    }
    return true;
  }

  function rejectPlan(reason = 'Plan rejected by operator'): void {
    planApproved = false;
    activeStepId = null;
    lastError = reason;
    status = 'failed';
  }

  function ingestAgUiEvent(event: AgUiEvent): void {
    switch (event.type) {
      case 'RUN_STARTED':
        if (planApproved) status = 'running';
        break;
      case 'STEP_STARTED':
        agUiObserver.onStepStarted?.({
          stepName: event.stepName,
          ...(event.stepId !== undefined ? { stepId: event.stepId } : {}),
        });
        break;
      case 'STEP_FINISHED':
        agUiObserver.onStepFinished?.({
          stepName: event.stepName,
          ...(event.stepId !== undefined ? { stepId: event.stepId } : {}),
          ...(event.error !== undefined ? { error: event.error } : {}),
        });
        break;
      case 'STATE_SNAPSHOT':
        agUiObserver.onStateSnapshot?.(event.snapshot);
        break;
      case 'STATE_DELTA':
        agUiObserver.onStateDelta?.(event.delta);
        break;
      case 'CUSTOM':
        agUiObserver.onCustomEvent?.(event.name, event.value);
        break;
      case 'RUN_ERROR':
        agUiObserver.onRunError?.({
          message: event.message,
          ...(event.code !== undefined ? { code: event.code } : {}),
        });
        break;
      case 'RUN_FINISHED':
        recomputeOverallStatus(steps);
        if (status === 'running') status = 'completed';
        break;
      default:
        break;
    }
  }

  function reset(): void {
    planTitle = '';
    planApproved = true;
    status = 'idle';
    steps = [];
    checkpoints = [];
    stateSnapshot = {};
    activeStepId = null;
    lastError = null;
  }

  return {
    get planTitle() { return planTitle; },
    get planApproved() { return planApproved; },
    get status() { return status; },
    get steps() { return steps; },
    get checkpoints() { return checkpoints; },
    get stateSnapshot() { return stateSnapshot; },
    get activeStepId() { return activeStepId; },
    get lastError() { return lastError; },
    agUiObserver,
    setPlan,
    approvePlan,
    rejectPlan,
    startStep,
    completeStep,
    failStep,
    retryStep,
    updateStateSnapshot,
    createCheckpoint,
    restoreCheckpoint,
    ingestAgUiEvent,
    reset,
  };
}
