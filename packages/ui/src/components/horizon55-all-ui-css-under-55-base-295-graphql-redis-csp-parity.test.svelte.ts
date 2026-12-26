import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CspDirectivePolicyInput,
  GraphqlSelectionSetInput,
  ProFormCspDirectivePolicy,
  ProFormGraphqlSelectionSet,
  ProFormRedisRespUri,
  RedisRespUriInput,
  inspectCspDirectivePolicySpec,
  inspectRedisRespUriSpec,
  parseGraphqlSelectionSetSpec,
} from '../pro/index.js';
import { sheetRecipe } from '../recipes.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiSrcDir = join(currentDir, '..');
const uiStylesDir = join(uiSrcDir, 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');

afterEach(() => {
  cleanup();
});

describe('Horizon-55 Lane 1: base.css <= 295L, 100% (10/10) UI Hand-Authored Non-Token/Base CSS <= 55L & GraphQL/RedisRESP/CSP3 ProForm Parity', () => {
  it('converges base.css <= 295L, all 10/10 @svadmin/ui non-token/base stylesheets <= 55L (0 #hex, 0 rgb()), migrates resizeHandle & file-input disabled rules to Tailwind v4, and slims sibling/blueprint stylesheets <= 14L', () => {
    const baseCss = readFileSync(join(uiStylesDir, 'base.css'), 'utf8');
    expect(baseCss.trimEnd().split('\n').length).toBeLessThanOrEqual(295);

    const sheetSlots = sheetRecipe();
    expect(sheetSlots.resizeHandle).toContain('in-data-[side=right]:cursor-col-resize');
    expect(sheetSlots.resizeHandle).toContain('in-data-[side=bottom]:cursor-row-resize');

    for (const rel of [
      join(uiSrcDir, 'tailwind.css'),
      join(uiStylesDir, 'aliases.css'),
      join(uiStylesDir, 'component-tokens.css'),
    ]) {
      const txt = readFileSync(rel, 'utf8');
      expect(txt.trimEnd().split('\n').length).toBeLessThanOrEqual(55);
      expect(txt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(txt).not.toMatch(/\brgba?\s*\(/iu);
    }

    const anatomyFiles = readdirSync(anatomyDir).filter((f) => f.endsWith('.css'));
    expect(anatomyFiles.length).toBe(7);
    for (const fn of anatomyFiles) {
      const content = readFileSync(join(anatomyDir, fn), 'utf8');
      expect(
        content.trimEnd().split('\n').length,
        `${fn} should be <= 55L`,
      ).toBeLessThanOrEqual(55);
      expect(content).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content).not.toMatch(/\brgba?\s*\(/iu);
    }

    const inputsCss = readFileSync(join(anatomyDir, 'inputs-and-dialogs.css'), 'utf8');
    expect(inputsCss).not.toContain('.svadmin-sheet-resize-handle');
    expect(inputsCss).not.toContain('.svadmin-file-input[data-disabled="true"]');

    for (const [sibRel, maxLines] of [
      ['packages/editor/src/styles/editor.css', 14],
      ['packages/editor/src/tailwind.css', 10],
      ['packages/ui-enterprise/styles/tailwind.css', 13],
      ['packages/create-svadmin/blueprints/customer-workspace/src/app.css', 4],
      ['packages/create-svadmin/blueprints/product-workspace/src/app.css', 4],
      ['design/admin-ui/preview/preview.css', 9],
      ['packages/surface/src/styles.css', 8],
      ['packages/surface/src/styles/layered.css', 8],
    ] as const) {
      const txt = readFileSync(join(repoRoot, sibRel), 'utf8');
      expect(
        txt.trimEnd().split('\n').length,
        `${sibRel} <= ${maxLines}L`,
      ).toBeLessThanOrEqual(maxLines);
      expect(txt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    }
  });

  it('validates and renders GraphqlSelectionSetInput, RedisRespUriInput, CspDirectivePolicyInput and their ProForm wrappers', async () => {
    expect(
      parseGraphqlSelectionSetSpec(
        'query GetInvoice($id: ID!) { invoice(id: $id) { id status } }',
      ).posture,
    ).toBe('bounded-persisted-query');
    expect(
      parseGraphqlSelectionSetSpec(
        'query Batch { a1: u(id: 1) { id } a2: u(id: 2) { id } a3: u(id: 3) { id } a4: u(id: 4) { id } }',
      ).posture,
    ).toBe('alias-batch-amplification-watch');
    expect(
      parseGraphqlSelectionSetSpec('query Probe { __schema { types { name } } }')
        .posture,
    ).toBe('introspection-or-depth-bomb-risk');
    expect(
      parseGraphqlSelectionSetSpec('query Bad { __proto__ { id } }').valid,
    ).toBe(false);

    expect(
      inspectRedisRespUriSpec(
        'rediss://svc_ledger@cache-eu1.corp.internal:6379/0?protocol=3',
      ).posture,
    ).toBe('tls-acl-authenticated');
    expect(
      inspectRedisRespUriSpec(
        'valkeys://cache-shared.corp.internal:6380/11?protocol=3',
      ).posture,
    ).toBe('tls-default-user-or-high-db-watch');
    expect(
      inspectRedisRespUriSpec('redis://default:PlainSecret99@10.24.0.18:6379/0')
        .posture,
    ).toBe('cleartext-or-inline-secret-risk');
    expect(
      inspectRedisRespUriSpec('rediss://__proto__@cache.internal:6379/0').valid,
    ).toBe(false);

    expect(
      inspectCspDirectivePolicySpec(
        "default-src 'none'; script-src 'nonce-r4nd0m99' 'strict-dynamic'; frame-ancestors 'none'",
      ).posture,
    ).toBe('nonce-strict-dynamic-hardened');
    expect(
      inspectCspDirectivePolicySpec(
        "default-src 'self'; script-src 'self' https://cdn.corp.example",
      ).posture,
    ).toBe('host-allowlist-missing-frame-watch');
    expect(
      inspectCspDirectivePolicySpec(
        "default-src *; script-src 'self' 'unsafe-eval'",
      ).posture,
    ).toBe('unsafe-eval-or-wildcard-risk');
    expect(
      inspectCspDirectivePolicySpec("default-src 'self'\r\nX-Injected: 1").valid,
    ).toBe(false);

    const gqlView = render(GraphqlSelectionSetInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-graphql-preset-Introspection & Depth Bomb Risk'),
    );
    expect(
      screen.getByTestId('svadmin-graphql-posture-badge').textContent,
    ).toContain('INTROSPECTION / DEPTH RISK');
    gqlView.unmount();

    const redisView = render(RedisRespUriInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-redis-uri-preset-Cleartext Inline Password Risk'),
    );
    expect(
      screen.getByTestId('svadmin-redis-uri-posture-badge').textContent,
    ).toContain('CLEARTEXT / INLINE SECRET');
    redisView.unmount();

    const cspView = render(CspDirectivePolicyInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-csp-preset-Unsafe-Eval & Wildcard Risk'),
    );
    expect(
      screen.getByTestId('svadmin-csp-posture-badge').textContent,
    ).toContain('UNSAFE-EVAL / WILDCARD');
    cspView.unmount();

    render(ProFormGraphqlSelectionSet, {
      name: 'persistedQuery',
      label: 'Persisted GraphQL Query',
    });
    render(ProFormRedisRespUri, {
      name: 'cacheEndpointUri',
      label: 'Redis RESP Endpoint',
    });
    render(ProFormCspDirectivePolicy, {
      name: 'gatewayCspHeader',
      label: 'Gateway CSP3 Policy',
    });
    expect(screen.getByTestId('svadmin-graphql-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-redis-uri-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-csp-input-field')).toBeTruthy();
  });
});
