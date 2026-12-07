import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import LiteSettingsPanel from './LiteSettingsPanel.svelte';
import LiteIcon from './LiteIcon.svelte';
import LiteAudioVisualInspector from './LiteAudioVisualInspector.svelte';
import LiteEmployeeOffboardingAuditor from './LiteEmployeeOffboardingAuditor.svelte';
import LiteFeatureFlagStudio from './LiteFeatureFlagStudio.svelte';
import LiteGatewayRouteEditor from './LiteGatewayRouteEditor.svelte';

describe('Lite final sweep part 1', () => {
  it('LiteSettingsPanel renders the settings-panel snapshot surface', () => {
    const view = render(LiteSettingsPanel, {});
    const node = view.container.querySelector('[data-kind="settings-panel"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('settings-panel');
  });

  it('LiteIcon renders the icon snapshot surface', () => {
    const view = render(LiteIcon, {});
    const node = view.container.querySelector('[data-kind="icon"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('icon');
  });

  it('LiteAudioVisualInspector renders the audio-visual-inspector snapshot surface', () => {
    const view = render(LiteAudioVisualInspector, {});
    const node = view.container.querySelector('[data-kind="audio-visual-inspector"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('audio-visual-inspector');
  });

  it('LiteEmployeeOffboardingAuditor renders the offboarding-auditor snapshot surface', () => {
    const view = render(LiteEmployeeOffboardingAuditor, {});
    const node = view.container.querySelector('[data-kind="offboarding-auditor"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('offboarding-auditor');
  });

  it('LiteFeatureFlagStudio renders the feature-flag-studio snapshot surface', () => {
    const view = render(LiteFeatureFlagStudio, {});
    const node = view.container.querySelector('[data-kind="feature-flag-studio"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('feature-flag-studio');
  });

  it('LiteGatewayRouteEditor renders the gateway-route-editor snapshot surface', () => {
    const view = render(LiteGatewayRouteEditor, {});
    const node = view.container.querySelector('[data-kind="gateway-route-editor"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('gateway-route-editor');
  });
});
