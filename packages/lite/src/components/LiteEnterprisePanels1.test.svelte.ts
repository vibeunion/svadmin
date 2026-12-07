import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteAccessRevocationMatrix from './LiteAccessRevocationMatrix.svelte';
import LiteApprovalTimeline from './LiteApprovalTimeline.svelte';
import LiteAuditSnapshotCapture from './LiteAuditSnapshotCapture.svelte';
import LiteCannedResponsePicker from './LiteCannedResponsePicker.svelte';
import LiteContentModerationCenter from './LiteContentModerationCenter.svelte';
import LiteContractClauseDiffViewer from './LiteContractClauseDiffViewer.svelte';
import LiteDataFreshnessIndicator from './LiteDataFreshnessIndicator.svelte';
import LiteDataImportPipeline from './LiteDataImportPipeline.svelte';
import LiteDataRetentionPolicyEditor from './LiteDataRetentionPolicyEditor.svelte';
import LiteElectronicSealInspector from './LiteElectronicSealInspector.svelte';
import LiteExcelExportButton from './LiteExcelExportButton.svelte';
import LiteFieldMappingBuilder from './LiteFieldMappingBuilder.svelte';

afterEach(() => cleanup());

describe('Lite enterprise panels part 1', () => {
  it('LiteAccessRevocationMatrix exposes its access-revocation region', () => {
    const view = render(LiteAccessRevocationMatrix, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('access-revocation');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteApprovalTimeline exposes its approval-timeline region', () => {
    const view = render(LiteApprovalTimeline, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('approval-timeline');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteAuditSnapshotCapture exposes its audit-snapshot region', () => {
    const view = render(LiteAuditSnapshotCapture, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('audit-snapshot');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteCannedResponsePicker exposes its canned-response region', () => {
    const view = render(LiteCannedResponsePicker, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('canned-response');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteContentModerationCenter exposes its content-moderation region', () => {
    const view = render(LiteContentModerationCenter, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('content-moderation');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteContractClauseDiffViewer exposes its contract-clause-diff region', () => {
    const view = render(LiteContractClauseDiffViewer, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('contract-clause-diff');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteDataFreshnessIndicator exposes its data-freshness region', () => {
    const view = render(LiteDataFreshnessIndicator, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('data-freshness');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteDataImportPipeline exposes its data-import-pipeline region', () => {
    const view = render(LiteDataImportPipeline, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('data-import-pipeline');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteDataRetentionPolicyEditor exposes its data-retention region', () => {
    const view = render(LiteDataRetentionPolicyEditor, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('data-retention');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteElectronicSealInspector exposes its electronic-seal region', () => {
    const view = render(LiteElectronicSealInspector, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('electronic-seal');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteExcelExportButton exposes its excel-export region', () => {
    const view = render(LiteExcelExportButton, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('excel-export');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });

  it('LiteFieldMappingBuilder exposes its field-mapping region', () => {
    const view = render(LiteFieldMappingBuilder, { title: 'Panel title' });
    const region = view.getByRole('region', { name: 'Panel title' });
    expect(region.getAttribute('data-kind')).toBe('field-mapping');
    expect(region.getAttribute('aria-label')).toBe('Panel title');
  });
});
