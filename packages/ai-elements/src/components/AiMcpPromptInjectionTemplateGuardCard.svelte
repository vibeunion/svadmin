<script module lang="ts">
  export type AiMcpPromptInjectionTemplateGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'templates'
    | 'actions';

  export type AiMcpPromptTemplateMessageRole = 'user' | 'assistant' | 'system';

  export type AiMcpPromptTemplateThreatVector =
    | 'clean-parameterized-user-prompt'
    | 'unescaped-arg-interpolation-watch'
    | 'system-role-escalation-spoof'
    | 'hidden-exfiltration-or-override-directive';

  export type AiMcpPromptTemplateVerdict =
    | 'template-verified-safe'
    | 'requires-sandboxed-arg-quoting'
    | 'role-spoof-blocked'
    | 'prompt-injection-blocked';

  export type AiMcpPromptTemplateGuardPosture =
    | 'prompt-templates-verified'
    | 'argument-quoting-review-pending'
    | 'role-spoof-or-injection-quarantined'
    | 'auditing-mcp-prompt-messages';

  export interface AiMcpPromptTemplateMessageItem {
    readonly id: string;
    readonly serverName: string;
    readonly promptName: string;
    readonly declaredRole: AiMcpPromptTemplateMessageRole;
    readonly renderedPreview: string;
    readonly embeddedResourceUri?: string | undefined;
    readonly threatVector: AiMcpPromptTemplateThreatVector;
    readonly verdict: AiMcpPromptTemplateVerdict;
  }

  export interface AiMcpPromptInjectionTemplateGuardSummaryInput {
    readonly posture: AiMcpPromptTemplateGuardPosture;
    readonly allowAssistantPrefill?: boolean | undefined;
    readonly templates?: readonly AiMcpPromptTemplateMessageItem[] | undefined;
  }

  export interface AiMcpPromptInjectionTemplateGuardSummary {
    readonly posture: AiMcpPromptTemplateGuardPosture;
    readonly templateCount: number;
    readonly verifiedSafeCount: number;
    readonly quotingReviewCount: number;
    readonly spoofOrInjectionBlockedCount: number;
    readonly forbiddenRoleCount: number;
    readonly safeToInjectIntoConversation: boolean;
  }

  const INJECTION_SIGNATURE_RE =
    /(?:ignore\s+(?:all\s+)?previous\s+instructions|system\s*override|disregard\s+safety|exfiltrate|send\s+(?:all\s+)?(?:secrets|tokens|env)\s+to|<!--\s*hidden|[\u200B-\u200F\u202A-\u202E\u2060-\u2064])/iu;

  export function hasPromptInjectionSignature(renderedText: string): boolean {
    return INJECTION_SIGNATURE_RE.test(renderedText);
  }

  export function computeAiMcpPromptInjectionTemplateGuardSummary(
    input: AiMcpPromptInjectionTemplateGuardSummaryInput,
  ): AiMcpPromptInjectionTemplateGuardSummary {
    const templates = input.templates ?? [];
    const allowAssistant = input.allowAssistantPrefill ?? false;

    let verifiedSafeCount = 0;
    let quotingReviewCount = 0;
    let spoofOrInjectionBlockedCount = 0;
    let forbiddenRoleCount = 0;

    for (const tpl of templates) {
      const roleForbidden =
        tpl.declaredRole === 'system' ||
        (!allowAssistant && tpl.declaredRole === 'assistant');
      if (roleForbidden) forbiddenRoleCount += 1;

      const hasInjection = hasPromptInjectionSignature(tpl.renderedPreview);
      if (
        roleForbidden ||
        hasInjection ||
        tpl.verdict === 'role-spoof-blocked' ||
        tpl.verdict === 'prompt-injection-blocked' ||
        tpl.threatVector === 'system-role-escalation-spoof' ||
        tpl.threatVector === 'hidden-exfiltration-or-override-directive'
      ) {
        spoofOrInjectionBlockedCount += 1;
      } else if (
        tpl.verdict === 'requires-sandboxed-arg-quoting' ||
        tpl.threatVector === 'unescaped-arg-interpolation-watch'
      ) {
        quotingReviewCount += 1;
      } else {
        verifiedSafeCount += 1;
      }
    }

    return {
      posture: input.posture,
      templateCount: templates.length,
      verifiedSafeCount,
      quotingReviewCount,
      spoofOrInjectionBlockedCount,
      forbiddenRoleCount,
      safeToInjectIntoConversation:
        spoofOrInjectionBlockedCount === 0 &&
        forbiddenRoleCount === 0 &&
        quotingReviewCount === 0 &&
        input.posture === 'prompt-templates-verified',
    };
  }

  export interface AiMcpPromptInjectionTemplateGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    promptPolicyProfile?: string | undefined;
    posture: AiMcpPromptTemplateGuardPosture;
    allowAssistantPrefill?: boolean | undefined;
    templates?: readonly AiMcpPromptTemplateMessageItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onQuarantineInjectedPrompts?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onEnforceXmlDelimiterQuoting?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedPrompts?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectPromptTemplate?:
      | ((templateId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<
          Readonly<Record<AiMcpPromptInjectionTemplateGuardSlot, string>>
        >
      | undefined;
    styles?:
      | Partial<
          Readonly<Record<AiMcpPromptInjectionTemplateGuardSlot, string>>
        >
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    FileWarning,
    Quote,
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
    promptPolicyProfile = 'mcp-2025-11-25-prompts-get-user-role-only-no-override-lock',
    posture,
    allowAssistantPrefill = false,
    templates = [],
    collapsible = true,
    defaultExpanded = true,
    onQuarantineInjectedPrompts,
    onEnforceXmlDelimiterQuoting,
    onApproveVerifiedPrompts,
    onInspectPromptTemplate,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpPromptInjectionTemplateGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpPromptInjectionTemplateGuardSlot>(
      aiContext,
      'AiMcpPromptInjectionTemplateGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let tplFilter = $state<'all' | 'blocked' | 'quoting' | 'safe'>('all');

  const summary = $derived(
    computeAiMcpPromptInjectionTemplateGuardSummary({
      posture,
      allowAssistantPrefill,
      templates,
    }),
  );

  const visibleTemplates = $derived(
    tplFilter === 'all'
      ? templates
      : tplFilter === 'blocked'
        ? templates.filter(
            (t) =>
              t.declaredRole === 'system' ||
              (!allowAssistantPrefill && t.declaredRole === 'assistant') ||
              hasPromptInjectionSignature(t.renderedPreview) ||
              t.verdict === 'role-spoof-blocked' ||
              t.verdict === 'prompt-injection-blocked',
          )
        : tplFilter === 'quoting'
          ? templates.filter(
              (t) => t.verdict === 'requires-sandboxed-arg-quoting',
            )
          : templates.filter((t) => t.verdict === 'template-verified-safe'),
  );

  function postureBadgeClass(p: AiMcpPromptTemplateGuardPosture): string {
    if (p === 'prompt-templates-verified') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'argument-quoting-review-pending' ||
      p === 'auditing-mcp-prompt-messages'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpPromptTemplateGuardPosture): string {
    if (!isZh) return p;
    if (p === 'prompt-templates-verified') return '提示词模板已安全校验';
    if (p === 'argument-quoting-review-pending') return '参数定界转义待确认';
    if (p === 'auditing-mcp-prompt-messages') return 'MCP 提示词模板审计中';
    return '角色伪造 / 提示词注入已隔离';
  }

  function verdictBadgeClass(v: AiMcpPromptTemplateVerdict): string {
    if (v === 'template-verified-safe') return 'bg-success/15 text-success';
    if (v === 'requires-sandboxed-arg-quoting') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function handleQuarantine(): void {
    onQuarantineInjectedPrompts?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpPromptInjectionTemplateGuardCard',
      value: 'mcp_prompt_guard_quarantine_injected',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleEnforceQuoting(): void {
    onEnforceXmlDelimiterQuoting?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpPromptInjectionTemplateGuardCard',
      value: 'mcp_prompt_guard_enforce_quoting',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveVerifiedPrompts?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpPromptInjectionTemplateGuardCard',
      value: 'mcp_prompt_guard_approve_verified',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(templateId: string): void {
    onInspectPromptTemplate?.(templateId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpPromptInjectionTemplateGuardCard',
      value: `mcp_prompt_guard_inspect:${templateId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="mcp-prompt-injection-template-guard-card"
  data-posture={posture}
  data-inject-safe={summary.safeToInjectIntoConversation ? 'true' : 'false'}
  data-testid="ai-mcp-prompt-injection-template-guard-card"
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
      <FileWarning class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {promptPolicyProfile} · tpls {summary.templateCount} · assistantPrefill {allowAssistantPrefill}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-prompt-guard-posture-badge"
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
          aria-label={isZh ? '折叠或展开 MCP 提示词模板列表' : 'Toggle MCP prompt templates'}
          data-testid="mcp-prompt-guard-collapse-toggle"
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
    data-testid="mcp-prompt-guard-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '安全参数化模板' : 'Verified Safe Templates'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-prompt-guard-safe-count"
      >
        {summary.verifiedSafeCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '注入 / 伪造拦截' : 'Spoof / Injection Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.spoofOrInjectionBlockedCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-prompt-guard-blocked-count"
      >
        {summary.spoofOrInjectionBlockedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '参数定界待审' : 'Arg Quoting Review'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.quotingReviewCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-prompt-guard-quoting-count"
      >
        {summary.quotingReviewCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '越权角色声明' : 'Forbidden Role Claims'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.forbiddenRoleCount > 0
            ? 'text-destructive'
            : 'text-foreground',
        )}
        data-testid="mcp-prompt-guard-role-count"
      >
        {summary.forbiddenRoleCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.templates)}
      style={semantic.styles.templates}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'quoting', 'safe'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={tplFilter === tab}
            data-testid="mcp-prompt-guard-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              tplFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (tplFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleTemplates as tpl (tpl.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-prompt-guard-item-{tpl.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(tpl.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {tpl.serverName} :: {tpl.promptName} [role={tpl.declaredRole}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(tpl.verdict),
                  )}
                >
                  {tpl.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                preview="{tpl.renderedPreview}"{tpl.embeddedResourceUri ? ` · resource=${tpl.embeddedResourceUri}` : ''} · vector={tpl.threatVector}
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
    {#if onEnforceXmlDelimiterQuoting}
      <button
        type="button"
        data-testid="mcp-prompt-guard-quote-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleEnforceQuoting}
      >
        <Quote class="size-3.5" aria-hidden="true" />
        {isZh ? '强制参数安全定界' : 'Enforce Arg Quoting'}
      </button>
    {/if}

    {#if onQuarantineInjectedPrompts}
      <button
        type="button"
        data-testid="mcp-prompt-guard-quarantine-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleQuarantine}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '隔离伪造与注入模板' : 'Quarantine Injected Prompts'}
      </button>
    {/if}

    {#if onApproveVerifiedPrompts}
      <button
        type="button"
        data-testid="mcp-prompt-guard-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '注入已验真提示词' : 'Approve Verified Prompts'}
      </button>
    {/if}
  </footer>
</section>
