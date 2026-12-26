import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  GatewayApiHttpRouteInput,
  OpenApiWebhookCallbackInput,
  ProFormGatewayApiHttpRoute,
  ProFormOpenApiWebhookCallback,
  ProFormWireGuardPeerEndpoint,
  WireGuardPeerEndpointInput,
  inspectGatewayApiHttpRouteSpec,
  inspectOpenApiWebhookCallbackSpec,
  inspectWireGuardPeerEndpointSpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiSrcDir = join(currentDir, '..');
const uiStylesDir = join(uiSrcDir, 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');

afterEach(() => {
  cleanup();
});

describe('Horizon-60 Lane 1: base.css <= 11L, 100% (10/10) UI Non-Token/Base CSS <= 11L (9/10 <= 9L), Entry CSS <= 9L & GatewayAPI/WireGuard/OpenApiWebhook ProForm Parity', () => {
  it('converges base.css <= 11L, all 10/10 @svadmin/ui non-token/base stylesheets <= 11L (9/10 <= 9L), all 8 package entry stylesheets <= 9L, and migrates form/pagination/card/header rules to Tailwind v4', () => {
    const baseCss = readFileSync(join(uiStylesDir, 'base.css'), 'utf8');
    expect(baseCss.trimEnd().split('\n').length).toBeLessThanOrEqual(11);

    expect(
      readFileSync(join(currentDir, 'AutoForm.svelte'), 'utf8'),
    ).toContain('[[data-form-layout=horizontal]_&>div:not([data-svadmin-field-error])]:grid');
    expect(
      readFileSync(join(currentDir, 'AutoFormGroupCard.svelte'), 'utf8'),
    ).toContain('[[data-form-layout=horizontal][data-label-align=right]_&_label]:justify-end');
    expect(
      readFileSync(join(currentDir, 'FieldRenderer.svelte'), 'utf8'),
    ).toContain('[.layout-clean-flat_&]:text-[length:var(--svadmin-text-body)]');
    expect(
      readFileSync(join(currentDir, 'AutoTableCardGrid.svelte'), 'utf8'),
    ).toContain('[.layout-clean-flat_&]:min-w-0');
    expect(
      readFileSync(join(currentDir, 'AutoTablePagination.svelte'), 'utf8'),
    ).toContain('[.layout-clean-flat_&]:border-[var(--svadmin-border)]');
    expect(
      readFileSync(join(currentDir, 'PageHeader.svelte'), 'utf8'),
    ).toContain('gap-[var(--svadmin-page-header-gap,0.5rem)]');
    expect(
      readFileSync(join(currentDir, 'Breadcrumbs.svelte'), 'utf8'),
    ).toContain('[overflow-wrap:anywhere]');
    expect(
      readFileSync(join(currentDir, 'AppShellPage.svelte'), 'utf8'),
    ).toContain('[grid-area:topbar]');

    const contentCss = readFileSync(
      join(anatomyDir, 'content-and-metrics.css'),
      'utf8',
    );
    expect(contentCss).not.toContain('data-svadmin-show-card');
    expect(contentCss).not.toContain('data-svadmin-form-card');
    expect(contentCss).not.toContain('data-svadmin-pagination');

    const inputsCss = readFileSync(
      join(anatomyDir, 'inputs-and-dialogs.css'),
      'utf8',
    );
    expect(inputsCss).not.toContain('[data-svadmin-required]');
    expect(inputsCss).not.toContain('[data-svadmin-field-description]');
    expect(inputsCss).not.toContain('[data-svadmin-field-error]');

    const twTxt = readFileSync(join(uiSrcDir, 'tailwind.css'), 'utf8');
    expect(twTxt.trimEnd().split('\n').length).toBeLessThanOrEqual(8);
    expect(twTxt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(twTxt).not.toMatch(/\brgba?\s*\(/iu);

    const anatEntry = readFileSync(join(uiStylesDir, 'anatomy.css'), 'utf8');
    expect(anatEntry.trimEnd().split('\n').length).toBeLessThanOrEqual(7);

    for (const rel of [
      join(uiStylesDir, 'aliases.css'),
      join(uiStylesDir, 'component-tokens.css'),
    ]) {
      const txt = readFileSync(rel, 'utf8');
      expect(txt.trimEnd().split('\n').length).toBeLessThanOrEqual(4);
      expect(txt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(txt).not.toMatch(/\brgba?\s*\(/iu);
    }

    const anatomyFiles = readdirSync(anatomyDir).filter((f) =>
      f.endsWith('.css'),
    );
    expect(anatomyFiles).toHaveLength(7);
    let underNineCount = 3; // tailwind.css (8L), aliases.css (4L), component-tokens.css (4L)
    let underEightCount = 3;
    for (const file of anatomyFiles) {
      const txt = readFileSync(join(anatomyDir, file), 'utf8');
      const lineCount = txt.trimEnd().split('\n').length;
      expect(lineCount, `${file} <= 11L`).toBeLessThanOrEqual(11);
      if (lineCount <= 9) underNineCount += 1;
      if (lineCount <= 8) underEightCount += 1;
      expect(txt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(txt).not.toMatch(/\brgba?\s*\(/iu);
    }
    expect(underNineCount).toBeGreaterThanOrEqual(9);
    expect(underEightCount).toBeGreaterThanOrEqual(8);

    for (const entryRel of [
      'example/src/app.css',
      'packages/ai-elements/src/tailwind.css',
      'packages/ui-enterprise/src/tailwind.css',
      'packages/surface/src/tailwind.css',
      'packages/charts/src/tailwind.css',
      'packages/dock/src/tailwind.css',
      'packages/editor/src/tailwind.css',
      'packages/flow/src/tailwind.css',
    ]) {
      const txt = readFileSync(join(repoRoot, entryRel), 'utf8');
      expect(
        txt.trimEnd().split('\n').length,
        `${entryRel} <= 9L`,
      ).toBeLessThanOrEqual(9);
    }
  });

  it('validates GatewayApiHttpRouteInput & ProFormGatewayApiHttpRoute GEP-1742 timeout bounds and prototype-pollution guard', async () => {
    const ok = inspectGatewayApiHttpRouteSpec(
      'parent=prod-edge-gw; path=/api/v2/orders; requestTimeoutMs=3000; backendTimeoutMs=2000; backends=orders-stable:90,orders-canary:10',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe('gep1742-bounded-canary-hardened');
    expect(ok.canaryWeightPct).toBe(10);

    const risk = inspectGatewayApiHttpRouteSpec(
      'parent=public-gw; path=/; requestTimeoutMs=2000; backendTimeoutMs=4500; backends=monolith-svc:100',
    );
    expect(risk.valid).toBe(true);
    expect(risk.posture).toBe('backend-exceeds-request-or-unweighted-risk');

    const polluted = inspectGatewayApiHttpRouteSpec(
      'parent=__proto__; path=/api; requestTimeoutMs=1000; backendTimeoutMs=500; backends=svc:100',
    );
    expect(polluted.valid).toBe(false);

    render(GatewayApiHttpRouteInput, {});
    const badge = screen.getByTestId('svadmin-httproute-posture-badge');
    expect(badge.textContent).toContain('GEP-1742 HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-httproute-preset-Backend Timeout Exceeds Request Risk',
      ),
    );
    expect(badge.textContent).toContain('TIMEOUT VIOLATION RISK');

    cleanup();
    render(ProFormGatewayApiHttpRoute, {
      name: 'gatewayRoute',
      label: 'Gateway API HTTPRoute',
      required: true,
    });
    expect(screen.getByText('Gateway API HTTPRoute')).toBeTruthy();
  });

  it('validates WireGuardPeerEndpointInput & ProFormWireGuardPeerEndpoint Curve25519 key, PSK, and 0.0.0.0/0 route risk', async () => {
    const ok = inspectWireGuardPeerEndpointSpec(
      'publicKey=xTIBA5rboUvnH4htodjb6e697QjLERt1NAB4mZqp8Dg=; endpoint=wg-sgp1.mesh.internal:51820; allowedIPs=10.88.12.0/24,fd42:88:12::/64; psk=enabled; keepaliveSec=25',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe('psk-scoped-keepalive-hardened');

    const wildcard = inspectWireGuardPeerEndpointSpec(
      'publicKey=xTIBA5rboUvnH4htodjb6e697QjLERt1NAB4mZqp8Dg=; endpoint=198.51.100.42:51820; allowedIPs=0.0.0.0/0,::/0; psk=none; keepaliveSec=0',
    );
    expect(wildcard.valid).toBe(true);
    expect(wildcard.posture).toBe('full-tunnel-default-route-risk');

    render(WireGuardPeerEndpointInput, {});
    const badge = screen.getByTestId('svadmin-wireguard-posture-badge');
    expect(badge.textContent).toContain('WG MESH HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-wireguard-preset-Full-Tunnel 0.0.0.0/0 Route Risk',
      ),
    );
    expect(badge.textContent).toContain('0.0.0.0/0 ROUTE RISK');

    cleanup();
    render(ProFormWireGuardPeerEndpoint, {
      name: 'wgPeer',
      label: 'WireGuard Mesh Peer',
    });
    expect(screen.getByText('WireGuard Mesh Peer')).toBeTruthy();
  });

  it('validates OpenApiWebhookCallbackInput & ProFormOpenApiWebhookCallback OAS 3.1 runtime expressions and HMAC/TLS enforcement', async () => {
    const ok = inspectOpenApiWebhookCallbackSpec(
      'event=payment.settled; expr={$request.body#/callbackUrl}; scheme=tls; sigHeader=X-Webhook-Signature-256; idempotencyHeader=X-Webhook-Delivery-Id; maxRetries=5',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe('hmac-tls-idempotent-hardened');

    const risk = inspectOpenApiWebhookCallbackSpec(
      'event=order.created; expr={$request.query.target}; scheme=cleartext; sigHeader=none; idempotencyHeader=none; maxRetries=3',
    );
    expect(risk.valid).toBe(true);
    expect(risk.posture).toBe('unauthenticated-or-ssrf-callback-risk');

    render(OpenApiWebhookCallbackInput, {});
    const badge = screen.getByTestId('svadmin-openapi-webhook-posture-badge');
    expect(badge.textContent).toContain('OAS 3.1 WEBHOOK HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-openapi-webhook-preset-Cleartext Unsigned Callback Risk',
      ),
    );
    expect(badge.textContent).toContain('UNSIGNED / SSRF RISK');

    cleanup();
    render(ProFormOpenApiWebhookCallback, {
      name: 'webhookCallback',
      label: 'OAS 3.1 Webhook Callback',
    });
    expect(screen.getByText('OAS 3.1 Webhook Callback')).toBeTruthy();
  });
});
