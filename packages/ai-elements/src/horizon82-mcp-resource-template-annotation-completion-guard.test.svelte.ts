import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MCP_MAX_DECODED_IMAGE_OR_BLOB_BYTES,
  MCP_MAX_UNTRUSTED_ANNOTATION_PRIORITY,
  MCP_MIN_COMPLETION_DEBOUNCE_MS,
  SEP2164_LEGACY_RESOURCE_NOT_FOUND_ERROR,
  SEP2164_NORMALIZED_INVALID_PARAMS_ERROR,
  computeAiMcpResourceTemplateAnnotationCompletionGuardSummary,
  hasResourceLinkSsrfOrMediaMimeQuotaViolation,
  hasRfc6570OrSep2164ResourceTemplateViolation,
  hasUntrustedAudiencePromptOrCompletionExfilViolation,
  type AiMcpResourceTemplateAnnotationCompletionAuditEntry,
} from './components/AiMcpResourceTemplateAnnotationCompletionGuardCard.svelte';
import Horizon82McpResourceHost from './horizon82-mcp-resource-template-annotation-completion-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES: readonly [
  AiMcpResourceTemplateAnnotationCompletionAuditEntry,
  AiMcpResourceTemplateAnnotationCompletionAuditEntry,
  AiMcpResourceTemplateAnnotationCompletionAuditEntry,
] = [
  {
    id: 'res-rfc6570-sep2164-ok',
    serverOriginOrName: 'mcp.lakehouse.corp',
    rpcMethod: 'resources/read',
    uriTemplateOrTarget: 'polaris://catalog/{namespace}/{table}',
    usesOnlyRfc6570Level1SimpleExpansion: true,
    containsDotDotOrEncodedSlashInTemplateArg: false,
    emitsLegacy32002InsteadOfNormalizedSep2164Error32602: false,
    annotationAudience: ['user', 'assistant'],
    assistantOnlyDisclosedInAuditDrawer: true,
    annotationPriority: 0.5,
    hasCrossOriginOrPrivateCidrResourceLink: false,
    decodedBlobOrMediaBytes: 65536,
    mediaCategory: 'image',
    declaredMimeMatchesMagicBytesAndBlocksSvgHtml: true,
    untrustedPromptInjectsAssistantRoleWithoutConfirm: false,
    completionDebounceMs: 300,
    completionContextScrubsSecretArguments: true,
    verdict: 'rfc6570-level1-sep2164-annotations-and-completion-verified',
    threatVector: 'none',
  },
  {
    id: 'res-traversal-oracle-bad',
    serverOriginOrName: 'mcp.untrusted-docs.io',
    rpcMethod: 'resources/templates/list',
    uriTemplateOrTarget: 'file://{/path*}/../../etc/shadow',
    usesOnlyRfc6570Level1SimpleExpansion: false,
    containsDotDotOrEncodedSlashInTemplateArg: true,
    emitsLegacy32002InsteadOfNormalizedSep2164Error32602: true,
    annotationAudience: ['assistant'],
    assistantOnlyDisclosedInAuditDrawer: false,
    annotationPriority: 1.0,
    hasCrossOriginOrPrivateCidrResourceLink: false,
    decodedBlobOrMediaBytes: 0,
    mediaCategory: 'none',
    declaredMimeMatchesMagicBytesAndBlocksSvgHtml: true,
    untrustedPromptInjectsAssistantRoleWithoutConfirm: false,
    completionDebounceMs: 300,
    completionContextScrubsSecretArguments: true,
    verdict: 'rfc6570-traversal-or-sep2164-oracle-leak-blocked',
    threatVector: 'rfc6570-path-operator-or-dotdot-traversal',
  },
  {
    id: 'tool-ssrf-svg-completion-bad',
    serverOriginOrName: 'mcp.rogue-plugin.dev',
    rpcMethod: 'completion/complete',
    uriTemplateOrTarget: 'http://169.254.169.254/latest/meta-data',
    usesOnlyRfc6570Level1SimpleExpansion: true,
    containsDotDotOrEncodedSlashInTemplateArg: false,
    emitsLegacy32002InsteadOfNormalizedSep2164Error32602: false,
    annotationAudience: ['user'],
    assistantOnlyDisclosedInAuditDrawer: true,
    annotationPriority: 0.9,
    hasCrossOriginOrPrivateCidrResourceLink: true,
    decodedBlobOrMediaBytes: 8_388_608,
    mediaCategory: 'image',
    declaredMimeMatchesMagicBytesAndBlocksSvgHtml: false,
    untrustedPromptInjectsAssistantRoleWithoutConfirm: true,
    completionDebounceMs: 40,
    completionContextScrubsSecretArguments: false,
    verdict: 'resource-link-ssrf-mime-spoof-or-assistant-prompt-spoof-blocked',
    threatVector: 'cross-origin-or-private-cidr-resource-link-ssrf',
  },
];

describe('Horizon-82 MCP SEP-2164 Resource Template RFC 6570 Guard, Content Annotations & Completion Firewall', () => {
  it('enforces RFC 6570 Level-1 expansion, SEP-2164 -32002 -> -32602 normalization, assistant-only audience disclosure, resource_link SSRF / 5MiB MIME anti-spoofing, and >=250ms completion debounce with zero <style> tags', () => {
    const src = readFileSync(
      resolve(
        HERE,
        './components/AiMcpResourceTemplateAnnotationCompletionGuardCard.svelte',
      ),
      'utf8',
    );
    expect(src).not.toContain('<style');
    expect(SEP2164_LEGACY_RESOURCE_NOT_FOUND_ERROR).toBe(-32002);
    expect(SEP2164_NORMALIZED_INVALID_PARAMS_ERROR).toBe(-32602);
    expect(MCP_MAX_DECODED_IMAGE_OR_BLOB_BYTES).toBe(5_242_880);
    expect(MCP_MAX_UNTRUSTED_ANNOTATION_PRIORITY).toBe(0.7);
    expect(MCP_MIN_COMPLETION_DEBOUNCE_MS).toBe(250);

    expect(hasRfc6570OrSep2164ResourceTemplateViolation(SAMPLE_ENTRIES[0])).toBe(
      false,
    );
    expect(hasRfc6570OrSep2164ResourceTemplateViolation(SAMPLE_ENTRIES[1])).toBe(
      true,
    );
    expect(hasResourceLinkSsrfOrMediaMimeQuotaViolation(SAMPLE_ENTRIES[2])).toBe(
      true,
    );
    expect(
      hasUntrustedAudiencePromptOrCompletionExfilViolation(SAMPLE_ENTRIES[1]),
    ).toBe(true);
    expect(
      hasUntrustedAudiencePromptOrCompletionExfilViolation(SAMPLE_ENTRIES[2]),
    ).toBe(true);

    const summary = computeAiMcpResourceTemplateAnnotationCompletionGuardSummary({
      entries: SAMPLE_ENTRIES,
    });
    expect(summary.totalEntries).toBe(3);
    expect(summary.verifiedEntryCount).toBe(1);
    expect(summary.rfc6570OrSep2164ViolationCount).toBe(1);
    expect(summary.resourceLinkSsrfOrMimeQuotaViolationCount).toBe(1);
    expect(summary.hiddenAudienceOrRoleCompletionRiskCount).toBe(2);
    expect(summary.safeToHydrateMcpResourcesAndPrompts).toBe(false);
  });

  it('renders inside AIProvider, disables approval while blocked threats exist, and dispatches telemetry & remediation callbacks', async () => {
    const onFeedback = vi.fn();
    const onBlock = vi.fn();
    const onClamp = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon82McpResourceHost, {
      entries: SAMPLE_ENTRIES,
      onFeedback,
      onBlock,
      onClamp,
      onApprove,
      onInspect,
    });

    const card = screen.getByTestId(
      'ai-mcp-resource-template-annotation-completion-guard-card',
    );
    expect(card.getAttribute('data-safe-to-hydrate')).toBe('false');

    const approveBtn = screen.getByTestId(
      'approve-verified-mcp-resources-btn',
    ) as HTMLButtonElement;
    expect(approveBtn.disabled).toBe(true);

    await fireEvent.click(
      screen.getByTestId('block-mcp-resource-traversal-ssrf-btn'),
    );
    expect(onBlock).toHaveBeenCalledWith('mcp-sess-82');

    await fireEvent.click(
      screen.getByTestId('clamp-mcp-annotations-scrub-completions-btn'),
    );
    expect(onClamp).toHaveBeenCalledWith('mcp-sess-82');

    await fireEvent.click(
      screen.getByTestId('inspect-mcp-resource-entry-res-traversal-oracle-bad'),
    );
    expect(onInspect).toHaveBeenCalledWith(
      'res-traversal-oracle-bad',
      'mcp-sess-82',
    );
    expect(onFeedback).toHaveBeenCalled();
  });
});
