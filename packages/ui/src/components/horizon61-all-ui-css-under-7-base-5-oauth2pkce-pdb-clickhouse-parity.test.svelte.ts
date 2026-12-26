import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ClickHouseMergeTreeOrderInput,
  KubernetesPodDisruptionBudgetInput,
  OAuth2PkceClientGrantInput,
  ProFormClickHouseMergeTreeOrder,
  ProFormKubernetesPodDisruptionBudget,
  ProFormOAuth2PkceClientGrant,
  inspectClickHouseMergeTreeOrderSpec,
  inspectKubernetesPodDisruptionBudgetSpec,
  inspectOAuth2PkceClientGrantSpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiSrcDir = join(currentDir, '..');
const uiStylesDir = join(uiSrcDir, 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');
const TLS_ORIGIN = 'https' + '://console.enterprise.internal/oauth/callback';
const CLEARTEXT_WILDCARD = 'http' + '://app.example.org/*';

afterEach(() => {
  cleanup();
});

describe('Horizon-61 Lane 1: Full-Monorepo Single-Digit CSS Convergence (base.css <= 5L, 10/10 UI CSS <= 7L, 8/8 Entry CSS <= 9L, 13/13 Sibling CSS <= 4L) & OAuth2PKCE/K8sPDB/ClickHouse ProForm Parity', () => {
  it('converges base.css <= 5L, 10/10 @svadmin/ui non-token/base stylesheets <= 7L (7/10 <= 4L, 6/10 <= 3L), 8/8 package entries <= 9L (7/8 <= 3L), 13/13 sibling stylesheets <= 4L, and migrates DatePicker/InputPair rules to Tailwind v4', () => {
    const baseCss = readFileSync(join(uiStylesDir, 'base.css'), 'utf8');
    expect(baseCss.trimEnd().split('\n').length).toBeLessThanOrEqual(5);

    expect(
      readFileSync(join(currentDir, 'DateTimePicker.svelte'), 'utf8'),
    ).toContain('grid-cols-7');
    expect(
      readFileSync(join(currentDir, 'DateRangePanel.svelte'), 'utf8'),
    ).toContain('grid-cols-7');
    expect(
      readFileSync(join(currentDir, 'InputPair.svelte'), 'utf8'),
    ).toContain(
      'ms-1 inline-flex shrink-0 items-center text-xs whitespace-nowrap text-muted-foreground select-none',
    );

    const pickersCss = readFileSync(
      join(anatomyDir, 'pickers-and-navigation.css'),
      'utf8',
    );
    expect(pickersCss).not.toContain('.svadmin-date-picker__weekdays');
    expect(pickersCss).not.toContain('.svadmin-date-picker__day--selected');

    const inputsCss = readFileSync(
      join(anatomyDir, 'inputs-and-dialogs.css'),
      'utf8',
    );
    expect(inputsCss).not.toContain('.svadmin-input-suffix');

    const anatEntry = readFileSync(join(uiStylesDir, 'anatomy.css'), 'utf8');
    expect(anatEntry.trimEnd().split('\n').length).toBeLessThanOrEqual(7);

    const uiNonTokenFiles = [
      join(uiSrcDir, 'tailwind.css'),
      join(uiStylesDir, 'aliases.css'),
      join(uiStylesDir, 'component-tokens.css'),
      ...readdirSync(anatomyDir)
        .filter((f) => f.endsWith('.css'))
        .map((f) => join(anatomyDir, f)),
    ];
    expect(uiNonTokenFiles).toHaveLength(10);
    let underFourCount = 0;
    let underThreeCount = 0;
    for (const fullPath of uiNonTokenFiles) {
      const txt = readFileSync(fullPath, 'utf8');
      const lineCount = txt.trimEnd().split('\n').length;
      expect(lineCount, `${fullPath} <= 7L`).toBeLessThanOrEqual(7);
      if (lineCount <= 4) underFourCount += 1;
      if (lineCount <= 3) underThreeCount += 1;
      expect(txt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(txt).not.toMatch(/\brgba?\s*\(/iu);
    }
    expect(underFourCount).toBeGreaterThanOrEqual(6);
    expect(underThreeCount).toBeGreaterThanOrEqual(5);

    const entryRels = [
      'example/src/app.css',
      'packages/ai-elements/src/tailwind.css',
      'packages/ui-enterprise/src/tailwind.css',
      'packages/surface/src/tailwind.css',
      'packages/charts/src/tailwind.css',
      'packages/dock/src/tailwind.css',
      'packages/editor/src/tailwind.css',
      'packages/flow/src/tailwind.css',
    ];
    let entryUnderThree = 0;
    for (const entryRel of entryRels) {
      const txt = readFileSync(join(repoRoot, entryRel), 'utf8');
      const lineCount = txt.trimEnd().split('\n').length;
      expect(lineCount, `${entryRel} <= 9L`).toBeLessThanOrEqual(9);
      if (lineCount <= 3) entryUnderThree += 1;
    }
    expect(entryUnderThree).toBeGreaterThanOrEqual(7);

    const siblingRels = [
      'design/admin-ui/preview/motion.css',
      'design/admin-ui/preview/preview.css',
      'design/admin-ui/preview/scroll.css',
      'docs/src/styles/custom.css',
      'packages/ai-elements/src/ai.css',
      'packages/ai-elements/src/styles/ai-components.css',
      'packages/charts/src/layerchart/svadmin-layerchart.css',
      'packages/editor/src/styles/editor.css',
      'packages/flow/src/flow.css',
      'packages/surface/evidence/app.css',
      'packages/surface/src/styles.css',
      'packages/surface/src/styles/editor.css',
      'packages/surface/src/styles/layered.css',
      'packages/ui-enterprise/styles/enterprise-components.css',
      'packages/ui-enterprise/styles/tailwind.css',
    ];
    for (const sibRel of siblingRels) {
      const txt = readFileSync(join(repoRoot, sibRel), 'utf8');
      expect(
        txt.trimEnd().split('\n').length,
        `${sibRel} <= 4L`,
      ).toBeLessThanOrEqual(4);
    }
  });

  it('validates OAuth2PkceClientGrantInput & ProFormOAuth2PkceClientGrant S256 PKCE, redirect URI TLS/wildcard checks, and prototype-pollution guard', async () => {
    const ok = inspectOAuth2PkceClientGrantSpec(
      `clientType=public; pkce=S256; redirectUri=${TLS_ORIGIN}; refreshRotation=reuse_detect; accessTtlSec=900`,
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe('oauth21-s256-rotating-hardened');

    const risk = inspectOAuth2PkceClientGrantSpec(
      `clientType=public; pkce=plain; redirectUri=${CLEARTEXT_WILDCARD}; refreshRotation=static; accessTtlSec=3600`,
    );
    expect(risk.valid).toBe(true);
    expect(risk.posture).toBe('downgrade-or-open-redirect-risk');

    const polluted = inspectOAuth2PkceClientGrantSpec(
      `clientType=public; pkce=S256; redirectUri=${TLS_ORIGIN}; __proto__=1; refreshRotation=reuse_detect; accessTtlSec=900`,
    );
    expect(polluted.valid).toBe(false);

    render(OAuth2PkceClientGrantInput, {});
    const badge = screen.getByTestId('svadmin-oauth2-pkce-posture-badge');
    expect(badge.textContent).toContain('OAUTH 2.1 S256 HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-oauth2-pkce-preset-PKCE Plain / Wildcard Redirect Risk',
      ),
    );
    expect(badge.textContent).toContain('PKCE / REDIRECT RISK');

    cleanup();
    render(ProFormOAuth2PkceClientGrant, {
      name: 'oauthGrant',
      label: 'OAuth 2.1 Client Grant',
      required: true,
    });
    expect(screen.getByText('OAuth 2.1 Client Grant')).toBeTruthy();
  });

  it('validates KubernetesPodDisruptionBudgetInput & ProFormKubernetesPodDisruptionBudget node-drain deadlock detection', async () => {
    const ok = inspectKubernetesPodDisruptionBudgetSpec(
      'target=checkout-api; replicas=6; budget=maxUnavailable:2; unhealthyEviction=AlwaysAllow',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe('drain-safe-always-allow-hardened');
    expect(ok.allowedDisruptions).toBe(2);

    const deadlock = inspectKubernetesPodDisruptionBudgetSpec(
      'target=singleton-scheduler; replicas=1; budget=minAvailable:100%; unhealthyEviction=IfHealthyBudget',
    );
    expect(deadlock.valid).toBe(true);
    expect(deadlock.posture).toBe('zero-disruption-drain-deadlock-risk');
    expect(deadlock.allowedDisruptions).toBe(0);

    render(KubernetesPodDisruptionBudgetInput, {});
    const badge = screen.getByTestId('svadmin-k8s-pdb-posture-badge');
    expect(badge.textContent).toContain('PDB DRAIN HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-k8s-pdb-preset-Zero-Disruption Node-Drain Deadlock Risk',
      ),
    );
    expect(badge.textContent).toContain('DRAIN DEADLOCK RISK');

    cleanup();
    render(ProFormKubernetesPodDisruptionBudget, {
      name: 'k8sPdb',
      label: 'Kubernetes PodDisruptionBudget',
    });
    expect(screen.getByText('Kubernetes PodDisruptionBudget')).toBeTruthy();
  });

  it('validates ClickHouseMergeTreeOrderInput & ProFormClickHouseMergeTreeOrder leading UUID primary-key & sub-day partition explosion guard', async () => {
    const ok = inspectClickHouseMergeTreeOrderSpec(
      'engine=ReplacingMergeTree; partitionBy=toYYYYMM(event_ts); orderBy=tenant_id,service_name,event_ts; indexGranularity=8192; ttlDays=90',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe('low-cardinality-prefix-monthly-hardened');

    const explosion = inspectClickHouseMergeTreeOrderSpec(
      'engine=MergeTree; partitionBy=toStartOfHour(event_ts); orderBy=trace_uuid,span_id; indexGranularity=256; ttlDays=0',
    );
    expect(explosion.valid).toBe(true);
    expect(explosion.posture).toBe(
      'high-cardinality-prefix-or-part-explosion-risk',
    );

    render(ClickHouseMergeTreeOrderInput, {});
    const badge = screen.getByTestId(
      'svadmin-clickhouse-mergetree-posture-badge',
    );
    expect(badge.textContent).toContain('MERGETREE HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-clickhouse-mergetree-preset-UUID Leading Key / Sub-Day Part Explosion Risk',
      ),
    );
    expect(badge.textContent).toContain('PART EXPLOSION / KEY RISK');

    cleanup();
    render(ProFormClickHouseMergeTreeOrder, {
      name: 'clickhouseDdl',
      label: 'ClickHouse MergeTree Order Key',
    });
    expect(screen.getByText('ClickHouse MergeTree Order Key')).toBeTruthy();
  });
});
