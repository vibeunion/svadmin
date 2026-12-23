/**
 * Horizon-13: Stateful Interactive IM Card Action Callbacks.
 *
 * Parses platform callback envelopes for Lark/Feishu Card V2, DingTalk Interactive Card,
 * WeCom Template Card, Slack Block Kit, and Microsoft Teams Adaptive Card; executes the
 * OpenUI action chain, updates the hydrated live context, and recompiles an in-place patch payload.
 */

import type { OpenUIActionInvocation } from './openui-compact.js';
import { executeOpenUIActionChain, type ExecuteOpenUIActionChainOptions, type ExecutedOpenUIActionChainResult } from './openui-expressions.js';
import { parseOpenUIArbitraryProgram } from './openui-arbitrary-root.js';
import type { EnterpriseChannelCompileOptions } from './openui-enterprise-channels.js';
import {
  serializeOpenUILiveContext,
  hydrateOpenUILiveContext,
  type OpenUILiveContext,
  type OpenUILiveContextInput,
} from './openui-context-hydration.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import {
  normalizePlatform, detectPlatformFromPayload, extractInvocations, extractSurfaceId, compilePlatformCard,
} from './openui-channel-callbacks-core.js';
import type { OpenUIV1PersistedContext } from './openui-v1-envelope.js';
import type { SurfaceParamDefinition, SurfaceParamValues } from './reactive-params.js';
import type { JsonValue, SurfaceCatalog, SurfacePolicy, SurfaceSpec } from './types.js';

export type OpenUIChannelPlatform =
  | 'lark'
  | 'dingtalk'
  | 'wecom'
  | 'slack'
  | 'teams'
  | 'discord'
  | 'telegram'
  | 'whatsapp';

export interface OpenUIChannelSessionState {
  surfaceId?: string;
  program?: string;
  spec?: SurfaceSpec;
  catalog?: SurfaceCatalog;
  policy?: SurfacePolicy;
  stateParams?: SurfaceParamValues;
  params?: SurfaceParamValues;
  formValues?: Readonly<Record<string, JsonValue>>;
  dirtyFields?: readonly string[];
  liveContext?: OpenUILiveContextInput;
  context?: OpenUIV1PersistedContext | null;
  paramDefs?: ReadonlyMap<string, SurfaceParamDefinition>;
  toolProvider?: ExecuteOpenUIActionChainOptions['toolProvider'];
  storedMessage?: string;
}

export interface OpenUIChannelActionCallbackEvent {
  readonly platform?: string;
  readonly channel?: string;
  readonly payload?: unknown;
  readonly body?: unknown;
  readonly [key: string]: unknown;
}

export interface HandleOpenUIChannelActionCallbackOptions
  extends Partial<Omit<ExecuteOpenUIActionChainOptions, 'steps' | 'initialParams'>> {
  readonly platform?: string;
  readonly catalog?: SurfaceCatalog;
  readonly policy?: SurfacePolicy;
  readonly renderOptions?: EnterpriseChannelCompileOptions;
  readonly paramDefs?: ReadonlyMap<string, SurfaceParamDefinition>;
}

export interface OpenUIChannelActionCallbackResult {
  readonly ok: boolean;
  readonly platform: OpenUIChannelPlatform;
  readonly surfaceId: string;
  readonly status: ExecutedOpenUIActionChainResult['status'];
  readonly execution: ExecutedOpenUIActionChainResult;
  readonly steps: readonly OpenUIActionInvocation[];
  readonly context: OpenUILiveContext;
  readonly serializedContext: OpenUIV1PersistedContext;
  readonly patchPayload: unknown;
  readonly updateMode: 'in_place';
}

export async function handleOpenUIChannelActionCallback(
  event: OpenUIChannelActionCallbackEvent,
  sessionState: OpenUIChannelSessionState,
  options: HandleOpenUIChannelActionCallbackOptions = {},
): Promise<OpenUIChannelActionCallbackResult> {
  const rawPayload = event.payload ?? event.body ?? event;
  const platform =
    normalizePlatform(options.platform ?? event.platform ?? event.channel) ??
    detectPlatformFromPayload(rawPayload);
  const steps = extractInvocations(rawPayload);
  const surfaceId = extractSurfaceId(rawPayload, sessionState.surfaceId);

  const stateParams = sessionState.stateParams ?? sessionState.params;
  const liveSource: OpenUILiveContextInput = sessionState.liveContext ?? sessionState.context ?? {
    surfaceId,
    ...(stateParams !== undefined ? { stateParams } : {}),
    ...(sessionState.formValues !== undefined ? { formValues: sessionState.formValues } : {}),
    ...(sessionState.dirtyFields !== undefined ? { dirtyFields: sessionState.dirtyFields } : {}),
  };
  const live = hydrateOpenUILiveContext(serializeOpenUILiveContext({ ...liveSource, surfaceId: liveSource.surfaceId ?? surfaceId }));

  const paramDefs = options.paramDefs ?? sessionState.paramDefs;
  const toolProvider = options.toolProvider ?? sessionState.toolProvider;
  const execution = await executeOpenUIActionChain({
    ...options,
    steps,
    initialParams: { ...live.stateParams },
    ...(paramDefs !== undefined ? { paramDefs } : {}),
    ...(toolProvider !== undefined ? { toolProvider } : {}),
  });

  const changedDirty = new Set<string>(live.dirtyFields);
  for (const key of Object.keys(execution.nextParams)) {
    if (live.stateParams[key] !== execution.nextParams[key]) changedDirty.add(key);
  }
  const serializedContext = serializeOpenUILiveContext({
    surfaceId,
    formValues: live.formValues,
    stateParams: execution.nextParams,
    dirtyFields: [...changedDirty],
    revision: (live.revision ?? 0) + 1,
  });
  const nextContext = hydrateOpenUILiveContext(serializedContext);

  // Best-effort state mutation for stateful multi-callback sessions.
  try {
    sessionState.surfaceId = surfaceId;
    sessionState.liveContext = serializedContext;
    sessionState.context = serializedContext;
    sessionState.stateParams = execution.nextParams;
    sessionState.params = execution.nextParams;
    sessionState.formValues = nextContext.formValues;
    sessionState.dirtyFields = nextContext.dirtyFields;
  } catch {
    // frozen session state remains untouched; updated context is still returned.
  }

  let spec: SurfaceSpec | null = sessionState.spec ?? null;
  const catalog = options.catalog ?? sessionState.catalog ?? createRichSurfaceDefinitions();
  const policy: SurfacePolicy = options.policy ?? sessionState.policy ?? { resources: {} };
  if (sessionState.program) {
    try {
      const parsed = parseOpenUIArbitraryProgram(sessionState.program, { catalog, policy, final: true });
      if (parsed.spec) spec = parsed.spec;
    } catch {
      // keep fallback spec
    }
  }
  if (!spec) {
    throw new Error('OpenUI channel callback requires a valid program or SurfaceSpec in sessionState');
  }
  const renderOptions: EnterpriseChannelCompileOptions = {
    ...options.renderOptions,
    ...(options.renderOptions?.dashboardUrl ?? sessionState.stateParams?.['dashboardUrl'] as string | undefined
      ? { dashboardUrl: options.renderOptions?.dashboardUrl ?? sessionState.stateParams?.['dashboardUrl'] as string }
      : {}),
  };
  const patchPayload = compilePlatformCard(platform, spec, renderOptions);
  return {
    ok: execution.ok,
    platform,
    surfaceId,
    status: execution.status,
    execution,
    steps,
    context: nextContext,
    serializedContext,
    patchPayload,
    updateMode: 'in_place',
  };
}
