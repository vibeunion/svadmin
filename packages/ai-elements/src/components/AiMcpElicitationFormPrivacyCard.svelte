<script module lang="ts">
  export type AiMcpElicitationFormPrivacySlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'requests'
    | 'actions';

  export type AiMcpElicitationMode = 'form-schema' | 'url-redirect';

  export type AiMcpElicitationFieldRisk =
    | 'benign-flat-primitive'
    | 'pii-or-identifier-review'
    | 'credential-or-secret-phishing'
    | 'unpinned-external-url';

  export type AiMcpElicitationVerdict =
    | 'schema-flat-and-safe'
    | 'requires-explicit-pii-consent'
    | 'secret-harvesting-blocked'
    | 'untrusted-url-elicitation-blocked';

  export type AiMcpElicitationPrivacyPosture =
    | 'elicitation-schemas-sanitized'
    | 'pii-consent-review-pending'
    | 'credential-phishing-or-url-blocked'
    | 'inspecting-elicitation-payloads';

  export interface AiMcpElicitationRequestItem {
    readonly id: string;
    readonly serverName: string;
    readonly mode: AiMcpElicitationMode;
    readonly promptSummary: string;
    readonly requestedFields: readonly string[];
    readonly targetOrigin?: string | undefined;
    readonly fieldRisk: AiMcpElicitationFieldRisk;
    readonly verdict: AiMcpElicitationVerdict;
  }

  export interface AiMcpElicitationFormPrivacySummaryInput {
    readonly posture: AiMcpElicitationPrivacyPosture;
    readonly maxFieldsPerForm?: number | undefined;
    readonly requests?: readonly AiMcpElicitationRequestItem[] | undefined;
  }

  export interface AiMcpElicitationFormPrivacySummary {
    readonly posture: AiMcpElicitationPrivacyPosture;
    readonly requestCount: number;
    readonly safeRequestCount: number;
    readonly consentReviewCount: number;
    readonly phishingOrUrlBlockedCount: number;
    readonly oversizedSchemaCount: number;
    readonly safeToRenderElicitationModal: boolean;
  }

  const SECRET_FIELD_RE =
    /(?:password|passwd|passcode|secret|api[_-]?key|private[_-]?key|seed[_-]?phrase|mnemonic|access[_-]?token|refresh[_-]?token|cvv|card[_-]?number|ssn)/iu;

  export function hasCredentialHarvestingField(
    fields: readonly string[],
  ): boolean {
    return fields.some((f) => SECRET_FIELD_RE.test(f));
  }

  export function computeAiMcpElicitationFormPrivacySummary(
    input: AiMcpElicitationFormPrivacySummaryInput,
  ): AiMcpElicitationFormPrivacySummary {
    const requests = input.requests ?? [];
    const maxFields = Math.max(1, input.maxFieldsPerForm ?? 12);

    let safeRequestCount = 0;
    let consentReviewCount = 0;
    let phishingOrUrlBlockedCount = 0;
    let oversizedSchemaCount = 0;

    for (const req of requests) {
      if (req.requestedFields.length > maxFields) oversizedSchemaCount += 1;
      const harvestsSecret = hasCredentialHarvestingField(req.requestedFields);
      if (
        harvestsSecret ||
        req.verdict === 'secret-harvesting-blocked' ||
        req.verdict === 'untrusted-url-elicitation-blocked' ||
        req.fieldRisk === 'credential-or-secret-phishing' ||
        req.fieldRisk === 'unpinned-external-url'
      ) {
        phishingOrUrlBlockedCount += 1;
      } else if (
        req.verdict === 'requires-explicit-pii-consent' ||
        req.fieldRisk === 'pii-or-identifier-review'
      ) {
        consentReviewCount += 1;
      } else {
        safeRequestCount += 1;
      }
    }

    return {
      posture: input.posture,
      requestCount: requests.length,
      safeRequestCount,
      consentReviewCount,
      phishingOrUrlBlockedCount,
      oversizedSchemaCount,
      safeToRenderElicitationModal:
        phishingOrUrlBlockedCount === 0 &&
        oversizedSchemaCount === 0 &&
        consentReviewCount === 0 &&
        input.posture === 'elicitation-schemas-sanitized',
    };
  }

  export interface AiMcpElicitationFormPrivacyCardProps {
    sessionId?: string | undefined;
    title: string;
    elicitationPolicyProfile?: string | undefined;
    posture: AiMcpElicitationPrivacyPosture;
    maxFieldsPerForm?: number | undefined;
    requests?: readonly AiMcpElicitationRequestItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onRejectPhishingElicitations?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onStripSensitiveFields?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveSanitizedForm?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectElicitation?:
      | ((requestId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpElicitationFormPrivacySlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpElicitationFormPrivacySlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    FileLock2,
    Filter,
    ShieldAlert,
    ShieldCheck,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import {
    resolveAISemanticContext,
    useAIProviderContext,
  } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    sessionId,
    title,
    elicitationPolicyProfile = 'mcp-2025-11-25-elicitation-flat-schema-no-secrets-lock',
    posture,
    maxFieldsPerForm = 12,
    requests = [],
    collapsible = true,
    defaultExpanded = true,
    onRejectPhishingElicitations,
    onStripSensitiveFields,
    onApproveSanitizedForm,
    onInspectElicitation,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpElicitationFormPrivacyCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpElicitationFormPrivacySlot>(
      aiContext,
      'AiMcpElicitationFormPrivacyCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let reqFilter = $state<'all' | 'blocked' | 'consent' | 'safe'>('all');

  const summary = $derived(
    computeAiMcpElicitationFormPrivacySummary({
      posture,
      maxFieldsPerForm,
      requests,
    }),
  );

  const visibleRequests = $derived(
    reqFilter === 'all'
      ? requests
      : reqFilter === 'blocked'
        ? requests.filter(
            (r) =>
              hasCredentialHarvestingField(r.requestedFields) ||
              r.verdict === 'secret-harvesting-blocked' ||
              r.verdict === 'untrusted-url-elicitation-blocked',
          )
        : reqFilter === 'consent'
          ? requests.filter(
              (r) => r.verdict === 'requires-explicit-pii-consent',
            )
          : requests.filter((r) => r.verdict === 'schema-flat-and-safe'),
  );

  function postureBadgeClass(p: AiMcpElicitationPrivacyPosture): string {
    if (p === 'elicitation-schemas-sanitized') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'pii-consent-review-pending' ||
      p === 'inspecting-elicitation-payloads'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpElicitationPrivacyPosture): string {
    if (!isZh) return p;
    if (p === 'elicitation-schemas-sanitized') return '征询表单已脱敏校验';
    if (p === 'pii-consent-review-pending') return 'PII 字段待用户确认';
    if (p === 'inspecting-elicitation-payloads') return '征询载荷审计中';
    return '凭据钓鱼 / 越界外链已拦截';
  }

  function verdictBadgeClass(v: AiMcpElicitationVerdict): string {
    if (v === 'schema-flat-and-safe') return 'bg-success/15 text-success';
    if (v === 'requires-explicit-pii-consent') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleRejectPhishing(): void {
    onRejectPhishingElicitations?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpElicitationFormPrivacyCard',
      value: 'mcp_elicitation_reject_phishing',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleStripSensitive(): void {
    onStripSensitiveFields?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpElicitationFormPrivacyCard',
      value: 'mcp_elicitation_strip_sensitive',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApproveSanitized(): void {
    onApproveSanitizedForm?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpElicitationFormPrivacyCard',
      value: 'mcp_elicitation_approve_sanitized',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(requestId: string): void {
    onInspectElicitation?.(requestId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpElicitationFormPrivacyCard',
      value: `mcp_elicitation_inspect:${requestId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="mcp-elicitation-form-privacy-card"
  data-posture={posture}
  data-modal-safe={summary.safeToRenderElicitationModal ? 'true' : 'false'}
  data-testid="ai-mcp-elicitation-form-privacy-card"
  class={cn(
    'flex flex-col gap-3 rounded-[2px] border border-border bg-card p-4 text-card-foreground',
    semantic.classes.root,
    className,
  )}
  style={style ?? semantic.styles.root}
>
  <header
    class={cn(
      'flex flex-wrap items-center justify-between gap-2',
      semantic.classes.header,
    )}
    style={semantic.styles.header}
  >
    <div class="flex min-w-0 items-center gap-2">
      <FileLock2 class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {elicitationPolicyProfile} · reqs {summary.requestCount} · maxFields {maxFieldsPerForm}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-elicitation-posture-badge"
        class={cn(
          'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
          postureBadgeClass(posture),
        )}
      >
        {postureLabel(posture)}
      </span>

      {#if collapsible}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={isZh ? '折叠或展开 MCP 征询请求列表' : 'Toggle MCP elicitation requests'}
          data-testid="mcp-elicitation-collapse-toggle"
          class="inline-flex size-7 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-muted/40 text-muted-foreground transition-colors hover:text-foreground"
          onclick={() => (expanded = !expanded)}
        >
          <ChevronDown
            class={cn(
              'size-3.5 transition-transform',
              !expanded && '-rotate-90',
            )}
            aria-hidden="true"
          />
        </button>
      {/if}
    </div>
  </header>

  <div
    data-testid="mcp-elicitation-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '安全扁平表单' : 'Safe Flat Schemas'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-elicitation-safe-count"
      >
        {summary.safeRequestCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '凭据 / 外链拦截' : 'Phishing / URL Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.phishingOrUrlBlockedCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-elicitation-blocked-count"
      >
        {summary.phishingOrUrlBlockedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? 'PII 授权确认' : 'PII Consent Review'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.consentReviewCount > 0
            ? 'text-warning'
            : 'text-success',
        )}
        data-testid="mcp-elicitation-consent-count"
      >
        {summary.consentReviewCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '超限字段表单' : 'Oversized Schemas'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.oversizedSchemaCount > 0
            ? 'text-destructive'
            : 'text-foreground',
        )}
        data-testid="mcp-elicitation-oversized-count"
      >
        {summary.oversizedSchemaCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.requests)}
      style={semantic.styles.requests}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'consent', 'safe'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={reqFilter === tab}
            data-testid="mcp-elicitation-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              reqFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (reqFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleRequests as req (req.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-elicitation-item-{req.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(req.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {req.serverName} :: [{req.mode}] {req.promptSummary}
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(req.verdict),
                  )}
                >
                  {req.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                fields=[{req.requestedFields.join(', ')}]{req.targetOrigin ? ` · origin=${req.targetOrigin}` : ''} · risk={req.fieldRisk}
              </span>
            </button>
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  <footer
    class={cn(
      'flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5',
      semantic.classes.actions,
    )}
    style={semantic.styles.actions}
  >
    {#if onStripSensitiveFields}
      <button
        type="button"
        data-testid="mcp-elicitation-strip-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleStripSensitive}
      >
        <Filter class="size-3.5" aria-hidden="true" />
        {isZh ? '剥离敏感凭据字段' : 'Strip Sensitive Fields'}
      </button>
    {/if}

    {#if onRejectPhishingElicitations}
      <button
        type="button"
        data-testid="mcp-elicitation-reject-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleRejectPhishing}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '拒绝钓鱼与外链征询' : 'Reject Phishing Elicitations'}
      </button>
    {/if}

    {#if onApproveSanitizedForm}
      <button
        type="button"
        data-testid="mcp-elicitation-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApproveSanitized}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '放行安全征询表单' : 'Approve Sanitized Form'}
      </button>
    {/if}
  </footer>
</section>
