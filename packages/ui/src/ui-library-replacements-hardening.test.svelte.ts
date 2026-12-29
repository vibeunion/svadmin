import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { strFromU8, unzipSync } from 'fflate';
import { afterEach, describe, expect, it } from 'vitest';
import CidrInput, { parseCidrBlock } from './components/CidrInput.svelte';
import CronInput, { validatePosixCron5 } from './components/CronInput.svelte';
import MarkdownField from './components/fields/MarkdownField.svelte';
import GraphqlSelectionSetInput, {
  parseGraphqlSelectionSetSpec,
} from './components/GraphqlSelectionSetInput.svelte';
import IbanAccountInput, { validateIbanAccountSpec } from './components/IbanAccountInput.svelte';
import JwtClaimsInspectorInput, {
  DEFAULT_JWT_SAMPLE_PRESETS,
  inspectJwtStructureSpec,
} from './components/JwtClaimsInspectorInput.svelte';
import PemCertificateChainInput, {
  DEFAULT_PEM_CERTIFICATE_CHAIN_PRESETS,
  inspectPemCertificateChainSpec,
} from './components/PemCertificateChainInput.svelte';
import SemverInput, { bumpSemverTag, parseSemverTag } from './components/SemverInput.svelte';
import TextDiffViewer from './components/TextDiffViewer.svelte';
import WebAuthnPasskeyRelyingPartyInput, {
  inspectWebAuthnPasskeyRelyingPartySpec,
} from './components/WebAuthnPasskeyRelyingPartyInput.svelte';
import WireGuardPeerEndpointInput, {
  inspectWireGuardPeerEndpointSpec,
} from './components/WireGuardPeerEndpointInput.svelte';
import {
  addDecimalStrings,
  clampDecimalString,
  compareDecimalStrings,
  formatDecimalFixed,
  isValidDecimalString,
  multiplyDecimalStrings,
  normalizeDecimalString,
  subtractDecimalStrings,
} from './decimal-precision.js';
import { focusgroup } from './focusgroup.js';
import { computeOverlayPlacement, observeDualOverlayGeometry } from './overlay-geometry.js';
import { buildStyledMultiSheetXlsxBytes, serializeTableExportXlsx } from './table-xlsx-export.js';
import { computeVirtualColumns, computeVirtualRange } from './virtual-window.js';

afterEach(() => {
  cleanup();
});

describe('@svadmin/ui library replacements & security/correctness hardening', () => {
  it('compresses OOXML .xlsx with fflate DEFLATE and preserves supplementary Unicode Emoji & CJK Extension B', () => {
    const bytes = buildStyledMultiSheetXlsxBytes({
      sheets: [
        {
          sheetName: 'Unicode & Deflate',
          rows: [
            { title: 'Launch 🚀 𠮷野家 & <xml>', amount: 4200.5 },
            { title: '=SUM(1,2)', amount: 19.25 },
          ],
          fields: [
            { key: 'title', label: 'Title 🎯', type: 'text' },
            { key: 'amount', label: 'Amount', type: 'currency' },
          ],
          summaryColumns: [{ key: 'amount', type: 'sum' }],
        },
      ],
    });

    // PKZIP local file header magic: 0x50 0x4b 0x03 0x04, compression method offset 8 = 8 (DEFLATE)
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x50, 0x4b, 0x03, 0x04]);
    expect(bytes[8]).toBe(8);

    const unzipped = unzipSync(bytes);
    const sheetEntry = unzipped['xl/worksheets/sheet1.xml'];
    if (!sheetEntry) throw new Error('XLSX worksheet entry is missing');
    const sheet1Xml = strFromU8(sheetEntry);
    expect(sheet1Xml).toContain('Title 🎯');
    expect(sheet1Xml).toContain('Launch 🚀 𠮷野家 &amp; &lt;xml&gt;');
    expect(sheet1Xml).toContain('&apos;=SUM(1,2)');
    expect(sheet1Xml).toContain('<f>SUM(B2:B3)</f><v>4219.75</v>');

    const single = serializeTableExportXlsx({
      rows: [{ k: '🧪' }],
      fields: [{ key: 'k', label: 'Emoji', type: 'text' }],
    });
    const singleSheet = unzipSync(single)['xl/worksheets/sheet1.xml'];
    if (!singleSheet) throw new Error('XLSX worksheet entry is missing');
    expect(strFromU8(singleSheet)).toContain('🧪');
  });

  it('dynamically observes lazily-mounted popups in observeDualOverlayGeometry', async () => {
    const anchor = document.createElement('button');
    document.body.appendChild(anchor);
    let lazyPopup: HTMLElement | null = null;
    const updates: number[] = [];

    const controller = observeDualOverlayGeometry({
      getAnchor: () => anchor,
      getPopup: () => lazyPopup,
      side: 'bottom',
      sideOffset: 6,
      onUpdate: (p) => updates.push(p.top),
    });

    expect(updates.length).toBe(1);

    // Mount popup lazily after initial observeDualOverlayGeometry setup
    lazyPopup = document.createElement('div');
    document.body.appendChild(lazyPopup);
    await new Promise((r) => setTimeout(r, 15));
    expect(updates.length).toBeGreaterThanOrEqual(2);

    controller.destroy();
    lazyPopup.remove();
    anchor.remove();

    const flipped = computeOverlayPlacement({
      anchorRect: { top: 560, left: 40, width: 120, height: 30 },
      popupSize: { width: 180, height: 200 },
      viewportSize: { width: 800, height: 600 },
      side: 'bottom',
      sideOffset: 4,
    });
    expect(flipped.resolvedSide).toBe('top');
    expect(flipped.flipped).toBe(true);
  });

  it('memoizes dynamic virtual-window prefix sums across scroll frames and removes [16, 2000] px hard clamping', () => {
    let measureCalls = 0;
    const getItemSize = (idx: number): number => {
      measureCalls += 1;
      if (idx === 0) return 8; // < 16px compact divider
      if (idx === 1) return 3200; // > 2000px expanded row
      return 30;
    };

    const frame1 = computeVirtualRange({
      count: 100,
      scrollOffset: 0,
      viewportSize: 200,
      defaultItemSize: 30,
      overscan: 1,
      getItemSize,
    });
    expect(frame1.items[0]?.size).toBe(8);
    expect(frame1.items[1]?.size).toBe(3200);
    expect(frame1.totalSize).toBe(8 + 3200 + 98 * 30);
    expect(measureCalls).toBe(100);

    // Second scroll frame with identical (getItemSize, count, defaultItemSize) hits memoized Float64Array cache (0 extra O(N) calls)
    const frame2 = computeVirtualRange({
      count: 100,
      scrollOffset: 3300,
      viewportSize: 200,
      defaultItemSize: 30,
      overscan: 1,
      getItemSize,
    });
    expect(measureCalls).toBe(100);
    expect(frame2.startIndex).toBeGreaterThanOrEqual(1);

    const cols = Array.from({ length: 20 }, (_, i) => ({ key: `c${i}`, w: i === 0 ? 12 : 120 }));
    const getW = (c: { key: string; w: number }): number => c.w;
    const colWin = computeVirtualColumns({
      columns: cols,
      getColumnWidthPx: getW,
      scrollLeft: 0,
      viewportWidth: 300,
      overscan: 1,
    });
    expect(colWin.totalWidthPx).toBe(12 + 19 * 120);
  });

  it('skips [hidden], [inert], display:none, and visibility:hidden items in focusgroup roving navigation', () => {
    const toolbar = document.createElement('div');
    toolbar.innerHTML = `
      <button id="fg-1">One</button>
      <button id="fg-hidden" hidden>HiddenAttr</button>
      <div style="display: none"><button id="fg-dnone">DisplayNone</button></div>
      <button id="fg-vhid" style="visibility: hidden">VisHidden</button>
      <div inert><button id="fg-inert">Inert</button></div>
      <button id="fg-2">Two</button>
    `;
    document.body.appendChild(toolbar);

    const action = focusgroup(toolbar, { orientation: 'horizontal', wrap: true });
    const b1 = toolbar.querySelector<HTMLButtonElement>('#fg-1');
    const b2 = toolbar.querySelector<HTMLButtonElement>('#fg-2');
    const bHidden = toolbar.querySelector<HTMLButtonElement>('#fg-hidden');
    if (!b1 || !b2 || !bHidden) throw new Error('Focusgroup fixture buttons are missing');

    expect(b1.getAttribute('tabindex')).toBe('0');
    expect(b2.getAttribute('tabindex')).toBe('-1');
    expect(bHidden.hasAttribute('tabindex')).toBe(false);

    b1.focus();
    b1.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(b2);

    action.destroy();
    toolbar.remove();
  });

  it('diffs 1,200+ lines in TextDiffViewer via Myers O((N+M)D) without hitting the old 500-line fallback cliff', () => {
    const baseLines = Array.from({ length: 1200 }, (_, i) => `config_key_${i} = "stable"`);
    const nextLines = [...baseLines];
    nextLines[600] = 'config_key_600 = "updated"';

    const view = render(TextDiffViewer, {
      props: {
        oldText: baseLines.join('\n'),
        newText: nextLines.join('\n'),
        collapseUnchanged: true,
        contextLines: 1,
      },
    });

    expect(view.container.textContent).toContain('1 新增');
    expect(view.container.textContent).toContain('1 删除');
    expect(view.container.textContent).toContain('1199 未变更');
  });

  it('supports scientific notation and exponent caps in decimal-precision while preserving >53-bit precision', () => {
    expect(isValidDecimalString('1e-7')).toBe(true);
    expect(isValidDecimalString('2.5E+4')).toBe(true);
    expect(isValidDecimalString('1e5000')).toBe(false);
    expect(isValidDecimalString('NaN')).toBe(false);

    expect(normalizeDecimalString('1e-7')).toBe('0.0000001');
    expect(normalizeDecimalString('2.50e2')).toBe('250');
    expect(addDecimalStrings('1e-7', '2e-7')).toBe('0.0000003');
    expect(subtractDecimalStrings('9007199254740993.05', '0.04')).toBe('9007199254740993.01');
    expect(multiplyDecimalStrings('1234567890123456789.12', '2')).toBe('2469135780246913578.24');
    expect(compareDecimalStrings('1e-7', '9e-8')).toBe(1);
    expect(clampDecimalString('1e-9', { min: '1e-7' })).toBe('1e-7');
    expect(formatDecimalFixed('1.235e1', 2)).toBe('12.35');
  });

  it('parses GFM Markdown into sanitized HTML in MarkdownField while stripping XSS payloads', () => {
    const view = render(MarkdownField, {
      props: {
        value: [
          '## Release Notes',
          '',
          'Shipped **zero-eval** & `strict` mode:',
          '',
          '- [Safe Docs](https://svadmin.dev)',
          '- [XSS Link](javascript:alert(1))',
          '',
          '| Col | Val |',
          '| --- | --- |',
          '| A | 1 |',
          '',
          '<script>window.__pwned = true;</script><img src="https://svadmin.dev/logo.png" onerror="alert(1)">',
        ].join('\n'),
      },
    });

    expect(view.container.querySelector('h2')?.textContent).toBe('Release Notes');
    expect(view.container.querySelector('strong')?.textContent).toBe('zero-eval');
    expect(view.container.querySelector('code')?.textContent).toBe('strict');
    expect(view.container.querySelector('table')).not.toBeNull();
    expect(view.container.querySelector('script')).toBeNull();
    const img = view.container.querySelector('img');
    expect(img?.getAttribute('onerror')).toBeNull();
    const links = Array.from(view.container.querySelectorAll('a'));
    expect(links.some((a) => (a.getAttribute('href') ?? '').startsWith('javascript:'))).toBe(false);
  });

  it('validates all 9 Domain Spec Validator Inputs against RFC/security edge cases', async () => {
    // 1. CronInput (croner): rejects Feb 31 & Apr 31, supports JAN-DEC & MON-FRI
    expect(validatePosixCron5('0 0 31 2 *').valid).toBe(false);
    expect(validatePosixCron5('0 0 31 4 *').valid).toBe(false);
    expect(validatePosixCron5('0 0 29 2 *').valid).toBe(true);
    expect(validatePosixCron5('0 9 * JAN-DEC MON-FRI').valid).toBe(true);
    render(CronInput, { props: { value: '0 0 31 2 *' } }).unmount();

    // 2. CidrInput (ip-address): masks host bits, classifies IPv4-mapped IPv6, 0:0:0:0:0:0:0:1, CGNAT, multicast, fe80::/10
    expect(parseCidrBlock('10.0.1.99/24').normalized).toBe('10.0.1.0/24');
    expect(parseCidrBlock('fd00:10:20::abcd/64').normalized).toBe('fd00:10:20::/64');
    expect(parseCidrBlock('0:0:0:0:0:0:0:1').scope).toBe('loopback');
    expect(parseCidrBlock('::ffff:192.168.1.10/128').scope).toBe('private-rfc1918');
    expect(parseCidrBlock('100.64.10.1/10').scope).toBe('cgnat-rfc6598');
    expect(parseCidrBlock('224.0.0.1/4').scope).toBe('multicast');
    expect(parseCidrBlock('febf::1/10').scope).toBe('link-local');
    render(CidrInput, { props: { value: '10.0.1.99/24' } }).unmount();

    // 3. WireGuardPeerEndpointInput: validates allowedIPs octets, [IPv6]:port endpoints, and multiline INI [Peer] blocks
    const wgKey = 'xTIBA5rboUvnH4htodjb6e697QjLERt1NAB4mZqp8Dg=';
    expect(
      inspectWireGuardPeerEndpointSpec(
        `publicKey=${wgKey}; endpoint=198.51.100.1:51820; allowedIPs=999.88.12.0/24; psk=enabled; keepaliveSec=25`,
      ).valid,
    ).toBe(false);
    const wgIpv6Ini = inspectWireGuardPeerEndpointSpec(
      [
        '[Peer]',
        `PublicKey = ${wgKey}`,
        `PresharedKey = ${wgKey}`,
        'Endpoint = [2001:db8::42]:51820',
        'AllowedIPs = 10.88.12.0/24, fd42:88:12::/64',
        'PersistentKeepalive = 25',
      ].join('\n'),
    );
    expect(wgIpv6Ini.valid).toBe(true);
    expect(wgIpv6Ini.posture).toBe('psk-scoped-keepalive-hardened');
    render(WireGuardPeerEndpointInput, {}).unmount();

    // 4. GraphqlSelectionSetInput (graphql): handles # { comments, { filter: { ... } } input objects, rejects query { !@$ }
    const gqlWithCommentsAndInputObj = parseGraphqlSelectionSetSpec(
      '# unmatched { brace in comment\nquery Search($q: String) { orders(filter: { status: "PAID", nested: { min: 10 } }) { id total } }',
    );
    expect(gqlWithCommentsAndInputObj.valid).toBe(true);
    expect(gqlWithCommentsAndInputObj.aliasCount).toBe(0);
    expect(gqlWithCommentsAndInputObj.maxSelectionDepth).toBe(2);
    expect(parseGraphqlSelectionSetSpec('query { !@$ }').valid).toBe(false);
    render(GraphqlSelectionSetInput, {}).unmount();

    // 5. SemverInput (semver): parses and bumps strictly
    expect(parseSemverTag('v3.2.1-beta.4+exp.12').normalized).toBe('3.2.1-beta.4+exp.12');
    expect(parseSemverTag('1.02.3').valid).toBe(false);
    expect(bumpSemverTag('v1.9.4', 'minor')).toBe('v1.10.0');
    render(SemverInput, {}).unmount();

    // 6. WebAuthnPasskeyRelyingPartyInput (URL + tldts): parses [::1]:8443 and rejects bare public suffixes co.uk & github.io
    expect(
      inspectWebAuthnPasskeyRelyingPartySpec(
        'rpId=co.uk; origin=https://app.co.uk; userVerification=required; residentKey=required; attestation=direct',
      ).valid,
    ).toBe(false);
    expect(
      inspectWebAuthnPasskeyRelyingPartySpec(
        'rpId=github.io; origin=https://org.github.io; userVerification=required; residentKey=required; attestation=direct',
      ).valid,
    ).toBe(false);
    const ipv6LocalRp = inspectWebAuthnPasskeyRelyingPartySpec(
      'rpId=localhost; origin=https://[::1]:8443; userVerification=required; residentKey=required; attestation=none',
    );
    expect(ipv6LocalRp.valid).toBe(true);
    expect(ipv6LocalRp.posture).toBe('passkey-uv-required-origin-bound-hardened');
    render(WebAuthnPasskeyRelyingPartyInput, {}).unmount();

    // 7. PemCertificateChainInput (@peculiar/x509): accepts real DER X.509 and rejects non-ASN.1 base64
    const pemPreset = DEFAULT_PEM_CERTIFICATE_CHAIN_PRESETS[0];
    if (!pemPreset) throw new Error('PEM certificate chain preset is missing');
    expect(inspectPemCertificateChainSpec(pemPreset.pem).valid).toBe(true);
    expect(
      inspectPemCertificateChainSpec(
        `-----BEGIN CERTIFICATE-----\n${btoa('not an asn1 x509 certificate payload at all!!')}\n-----END CERTIFICATE-----`,
      ).valid,
    ).toBe(false);
    render(PemCertificateChainInput, {}).unmount();

    // 8. JwtClaimsInspectorInput (jose): decodes protected header & claims cleanly
    const jwtPreset = DEFAULT_JWT_SAMPLE_PRESETS[0];
    if (!jwtPreset) throw new Error('JWT sample preset is missing');
    const esJwt = inspectJwtStructureSpec(`Bearer ${jwtPreset.token}`);
    expect(esJwt.valid).toBe(true);
    expect(esJwt.alg).toBe('ES256');
    expect(esJwt.kid).toBe('kid-2026-01');
    render(JwtClaimsInspectorInput, {}).unmount();

    // 9. IbanAccountInput (ibantools): supports extended SWIFT countries (e.g. Monaco MC, France FR, Costa Rica CR) & rejects non-IBAN JP
    expect(validateIbanAccountSpec('MC58 1122 2000 0101 2345 6789 030').posture).toBe('mod97-verified');
    expect(validateIbanAccountSpec('FR76 3000 6000 0112 3456 7890 189').posture).toBe('mod97-verified');
    expect(validateIbanAccountSpec('JP12 3456 7890 1234 5678').valid).toBe(false);
    const ibanView = render(IbanAccountInput, {});
    const ibanInput = ibanView.getByTestId('svadmin-iban-input-field') as HTMLInputElement;
    await fireEvent.input(ibanInput, { target: { value: 'FR7630006000011234567890189' } });
    expect(ibanView.getByTestId('svadmin-iban-posture-badge').textContent).toContain('MOD-97 VERIFIED');
    ibanView.unmount();
  });
});
