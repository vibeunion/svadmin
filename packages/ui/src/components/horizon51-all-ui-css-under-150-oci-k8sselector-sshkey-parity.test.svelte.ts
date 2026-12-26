import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_SSH_PUBLIC_KEY_PRESETS,
  K8sLabelSelectorInput,
  OciImageRefInput,
  ProFormK8sLabelSelector,
  ProFormOciImageRef,
  ProFormSshPublicKey,
  SshPublicKeyInput,
  inspectSshPublicKeySpec,
  parseK8sLabelSelectorSpec,
  parseOciImageRefSpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiStylesDir = join(currentDir, '..', 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');

afterEach(() => {
  cleanup();
});

describe('Horizon-51 Lane 1: 100% (8/8) UI Core CSS <= 150L, Surface/Editor Convergence & OCI/K8sSelector/SSHKey ProForm Parity', () => {
  it('converges all 8/8 @svadmin/ui core stylesheets strictly <= 150L (0 #hex, 0 rgb()) and shrinks surface & editor stylesheets', () => {
    const ctCss = readFileSync(join(uiStylesDir, 'component-tokens.css'), 'utf8');
    expect(ctCss.trimEnd().split('\n').length).toBeLessThanOrEqual(150);
    expect(ctCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(ctCss).not.toMatch(/\brgba?\s*\(/iu);

    const anatomyFiles = readdirSync(anatomyDir).filter((f) => f.endsWith('.css'));
    expect(anatomyFiles.length).toBe(7);
    for (const fn of anatomyFiles) {
      const content = readFileSync(join(anatomyDir, fn), 'utf8');
      expect(
        content.trimEnd().split('\n').length,
        `${fn} should be <= 150L`,
      ).toBeLessThanOrEqual(150);
      expect(content).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content).not.toMatch(/\brgba?\s*\(/iu);
    }

    const surfaceCss = readFileSync(
      join(repoRoot, 'packages/surface/src/styles.css'),
      'utf8',
    );
    expect(surfaceCss.trimEnd().split('\n').length).toBeLessThanOrEqual(20);

    const surfaceLayeredCss = readFileSync(
      join(repoRoot, 'packages/surface/src/styles/layered.css'),
      'utf8',
    );
    expect(surfaceLayeredCss.trimEnd().split('\n').length).toBeLessThanOrEqual(20);

    const surfaceEditorCss = readFileSync(
      join(repoRoot, 'packages/surface/src/styles/editor.css'),
      'utf8',
    );
    expect(surfaceEditorCss.trimEnd().split('\n').length).toBeLessThanOrEqual(22);

    const tiptapEditorCss = readFileSync(
      join(repoRoot, 'packages/editor/src/styles/editor.css'),
      'utf8',
    );
    expect(tiptapEditorCss.trimEnd().split('\n').length).toBeLessThanOrEqual(55);
    expect(tiptapEditorCss).not.toContain('--editor-border');
  });

  it('validates and renders OciImageRefInput, K8sLabelSelectorInput, SshPublicKeyInput and their ProForm wrappers', async () => {
    expect(
      parseOciImageRefSpec(
        'ghcr.io/org/ledger-api:1.24.2@sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
      ).posture,
    ).toBe('digest-pinned-immutable');
    expect(
      parseOciImageRefSpec('registry.internal:5000/payments/api:2.1.0').posture,
    ).toBe('tag-unpinned');
    expect(parseOciImageRefSpec('nginx:latest').posture).toBe(
      'mutable-floating-risk',
    );
    expect(parseOciImageRefSpec('bad ref with spaces').valid).toBe(false);

    expect(
      parseK8sLabelSelectorSpec('app.kubernetes.io/name=ledger-api,tier=backend')
        .posture,
    ).toBe('exact-equality-pinned');
    expect(
      parseK8sLabelSelectorSpec('app=checkout,env in (prod,staging),!canary')
        .posture,
    ).toBe('set-scoped');
    expect(parseK8sLabelSelectorSpec('!spot-preemptible').posture).toBe(
      'match-all-unbounded',
    );
    expect(parseK8sLabelSelectorSpec('__proto__=bad').valid).toBe(false);

    expect(
      inspectSshPublicKeySpec(DEFAULT_SSH_PUBLIC_KEY_PRESETS[0]?.publicKey ?? '')
        .posture,
    ).toBe('modern-strong-key');
    expect(
      inspectSshPublicKeySpec(DEFAULT_SSH_PUBLIC_KEY_PRESETS[1]?.publicKey ?? '')
        .posture,
    ).toBe('modern-strong-key');
    expect(
      inspectSshPublicKeySpec(DEFAULT_SSH_PUBLIC_KEY_PRESETS[2]?.publicKey ?? '')
        .posture,
    ).toBe('deprecated-weak-key');
    expect(inspectSshPublicKeySpec('ssh-ed25519 not-base64').valid).toBe(false);

    const ociView = render(OciImageRefInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-oci-preset-Floating Latest Tag'),
    );
    expect(screen.getByTestId('svadmin-oci-posture-badge').textContent).toContain(
      'FLOATING TAG RISK',
    );
    ociView.unmount();

    const k8sView = render(K8sLabelSelectorInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-k8sselector-preset-Wildcard Match-All Risk'),
    );
    expect(
      screen.getByTestId('svadmin-k8sselector-posture-badge').textContent,
    ).toContain('UNBOUNDED MATCH-ALL');
    k8sView.unmount();

    const sshView = render(SshPublicKeyInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-sshkey-preset-Deprecated SSH-DSS'),
    );
    expect(
      screen.getByTestId('svadmin-sshkey-posture-badge').textContent,
    ).toContain('DEPRECATED WEAK');
    sshView.unmount();

    render(ProFormOciImageRef, { name: 'image', label: 'Container Image' });
    render(ProFormK8sLabelSelector, { name: 'selector', label: 'Pod Selector' });
    render(ProFormSshPublicKey, { name: 'deployKey', label: 'SSH Key' });
    expect(screen.getByTestId('svadmin-oci-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-k8sselector-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-sshkey-input-field')).toBeTruthy();
  });
});
