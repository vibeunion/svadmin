import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteRoleSwitcher from './LiteRoleSwitcher.svelte';
import LiteSensitiveWordAuditor from './LiteSensitiveWordAuditor.svelte';
import LiteServerStatusGrid from './LiteServerStatusGrid.svelte';
import LiteServiceDeskTicketCard from './LiteServiceDeskTicketCard.svelte';
import LiteShiftScheduler from './LiteShiftScheduler.svelte';
import LiteSslCertificateMonitorCard from './LiteSslCertificateMonitorCard.svelte';
import LiteSsoConnectionStudio from './LiteSsoConnectionStudio.svelte';
import LiteSsoSpMetadataPanel from './LiteSsoSpMetadataPanel.svelte';
import LiteTreeTransfer from './LiteTreeTransfer.svelte';
import LiteUsageCard from './LiteUsageCard.svelte';
import LiteWidgetContainer from './LiteWidgetContainer.svelte';
import LiteWorkflowProcessCard from './LiteWorkflowProcessCard.svelte';

afterEach(() => cleanup());

describe('Lite enterprise panels part 3', () => {
  it('LiteRoleSwitcher exposes its role-switcher region', () => {
    const view = render(LiteRoleSwitcher, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('role-switcher');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteSensitiveWordAuditor exposes its sensitive-word-auditor region', () => {
    const view = render(LiteSensitiveWordAuditor, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('sensitive-word-auditor');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteServerStatusGrid exposes its server-status region', () => {
    const view = render(LiteServerStatusGrid, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('server-status');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteServiceDeskTicketCard exposes its service-desk-ticket region', () => {
    const view = render(LiteServiceDeskTicketCard, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('service-desk-ticket');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteShiftScheduler exposes its shift-scheduler region', () => {
    const view = render(LiteShiftScheduler, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('shift-scheduler');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteSslCertificateMonitorCard exposes its ssl-certificate region', () => {
    const view = render(LiteSslCertificateMonitorCard, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('ssl-certificate');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteSsoConnectionStudio exposes its sso-studio region', () => {
    const view = render(LiteSsoConnectionStudio, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('sso-studio');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteSsoSpMetadataPanel exposes its sso-sp-metadata region', () => {
    const view = render(LiteSsoSpMetadataPanel, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('sso-sp-metadata');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteTreeTransfer exposes its tree-transfer region', () => {
    const view = render(LiteTreeTransfer, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('tree-transfer');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteUsageCard exposes its usage-card region', () => {
    const view = render(LiteUsageCard, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('usage-card');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteWidgetContainer exposes its widget-container region', () => {
    const view = render(LiteWidgetContainer, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('widget-container');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteWorkflowProcessCard exposes its workflow-process region', () => {
    const view = render(LiteWorkflowProcessCard, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('workflow-process');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });
});
