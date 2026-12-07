import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteHotkeysHelpModal from './LiteHotkeysHelpModal.svelte';
import LiteIpAccessRuleEditor from './LiteIpAccessRuleEditor.svelte';
import LiteMediaAuthenticityAuditCard from './LiteMediaAuthenticityAuditCard.svelte';
import LiteMediaGallery from './LiteMediaGallery.svelte';
import LiteNumberRoll from './LiteNumberRoll.svelte';
import LiteOrgTreePicker from './LiteOrgTreePicker.svelte';
import LitePricingCard from './LitePricingCard.svelte';
import LitePricingTable from './LitePricingTable.svelte';
import LitePrintPreviewModal from './LitePrintPreviewModal.svelte';
import LitePrintTemplateDesigner from './LitePrintTemplateDesigner.svelte';
import LiteQuotaProgressBar from './LiteQuotaProgressBar.svelte';
import LiteRateLimitPolicyPanel from './LiteRateLimitPolicyPanel.svelte';

afterEach(() => cleanup());

describe('Lite enterprise panels part 2', () => {
  it('LiteHotkeysHelpModal exposes its hotkeys-help region', () => {
    const view = render(LiteHotkeysHelpModal, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('hotkeys-help');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteIpAccessRuleEditor exposes its ip-access-rules region', () => {
    const view = render(LiteIpAccessRuleEditor, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('ip-access-rules');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteMediaAuthenticityAuditCard exposes its media-authenticity region', () => {
    const view = render(LiteMediaAuthenticityAuditCard, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('media-authenticity');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteMediaGallery exposes its media-gallery region', () => {
    const view = render(LiteMediaGallery, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('media-gallery');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteNumberRoll exposes its number-roll region', () => {
    const view = render(LiteNumberRoll, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('number-roll');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteOrgTreePicker exposes its org-tree region', () => {
    const view = render(LiteOrgTreePicker, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('org-tree');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LitePricingCard exposes its pricing-card region', () => {
    const view = render(LitePricingCard, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('pricing-card');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LitePricingTable exposes its pricing-table region', () => {
    const view = render(LitePricingTable, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('pricing-table');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LitePrintPreviewModal exposes its print-preview region', () => {
    const view = render(LitePrintPreviewModal, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('print-preview');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LitePrintTemplateDesigner exposes its print-template region', () => {
    const view = render(LitePrintTemplateDesigner, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('print-template');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteQuotaProgressBar exposes its quota-progress region', () => {
    const view = render(LiteQuotaProgressBar, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('quota-progress');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteRateLimitPolicyPanel exposes its rate-limit region', () => {
    const view = render(LiteRateLimitPolicyPanel, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('rate-limit');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });
});
