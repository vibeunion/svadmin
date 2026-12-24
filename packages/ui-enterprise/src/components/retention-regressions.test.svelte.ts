import { fireEvent, render } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import DataRetentionPolicyEditor from './DataRetentionPolicyEditor.svelte';
import type { RetentionPolicy } from './retention-utils.js';

const base: RetentionPolicy = { id: 'caller', name: 'CALLER', resource: 'audit',
  retentionDays: 30, action: 'hard_delete', status: 'paused', estimatedRows: 42,
  estimatedStorageMb: 21, filterCondition: 'caller = true', targetStorage: 'old',
  lastExecutedAt: 'yesterday', scheduleCron: '0 2 * * *' };
describe('retention save safety', () => {
  it('does not invent active policies for an empty input', () => {
    const view = render(DataRetentionPolicyEditor, { policies: [] });
    expect(view.container.textContent).toContain('No matching data retention policies');
    expect(view.queryByRole('button', { name: 'Edit' })).toBeNull();
  });
  it.each(['paused', 'draft'] as const)('preserves %s status and actual estimates', async status => {
    const onSave = vi.fn();
    const view = render(DataRetentionPolicyEditor, { policies: [{ ...base, status }], onSave });
    await fireEvent.click(view.getByRole('button', { name: 'Edit' }));
    await fireEvent.input(view.getByLabelText('Filter Condition (Optional SQL/DSL)'), { target: { value: '' } });
    await fireEvent.click(view.getByRole('button', { name: 'Save Policy' }));
    expect(onSave).toHaveBeenCalledOnce();
    const saved = onSave.mock.calls[0]?.[0][0] as RetentionPolicy | undefined;
    expect(saved).toMatchObject({ status, estimatedRows: 42, estimatedStorageMb: 21,
      lastExecutedAt: 'yesterday', scheduleCron: '0 2 * * *' });
    expect(saved).not.toHaveProperty('filterCondition');
    expect(saved).not.toHaveProperty('targetStorage');
    expect(base.filterCondition).toBe('caller = true');
  });
  it.each(['', '-1', '0', '1.5'])('rejects invalid retention days %s at the save boundary', async days => {
    const onSave = vi.fn();
    const view = render(DataRetentionPolicyEditor, { policies: [base], onSave });
    await fireEvent.click(view.getByRole('button', { name: 'Edit' }));
    await fireEvent.input(view.getByLabelText('Retention Days'), { target: { value: days } });
    await fireEvent.click(view.getByRole('button', { name: 'Save Policy' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(view.getByRole('alert').textContent).toContain('positive integer');
  });
  it('requires a resource and a target for archival actions', async () => {
    const onSave = vi.fn();
    const view = render(DataRetentionPolicyEditor, { policies: [base], onSave });
    await fireEvent.click(view.getByRole('button', { name: 'Edit' }));
    await fireEvent.input(view.getByLabelText('Target Resource'), { target: { value: '' } });
    await fireEvent.click(view.getByRole('button', { name: 'Save Policy' }));
    expect(view.getByRole('alert').textContent).toContain('target resource are required');
    await fireEvent.input(view.getByLabelText('Target Resource'), { target: { value: 'audit' } });
    await fireEvent.change(view.getByLabelText('Expiration Action'), { target: { value: 'archive_cold_storage' } });
    await fireEvent.input(view.getByLabelText('Archive Storage Path'), { target: { value: '' } });
    await fireEvent.click(view.getByRole('button', { name: 'Save Policy' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(view.getByRole('alert').textContent).toContain('Target storage path');
  });
  it('creates a draft with no fabricated volume estimates', async () => {
    const onSave = vi.fn();
    const view = render(DataRetentionPolicyEditor, { policies: [], onSave });
    await fireEvent.click(view.getByRole('button', { name: 'New Policy' }));
    await fireEvent.input(view.getByLabelText('Policy Name'), { target: { value: 'new' } });
    await fireEvent.input(view.getByLabelText('Target Resource'), { target: { value: 'audit' } });
    await fireEvent.input(view.getByLabelText('Archive Storage Path'), { target: { value: 's3://caller/archive' } });
    await fireEvent.click(view.getByRole('button', { name: 'Save Policy' }));
    expect(onSave).toHaveBeenCalledWith([expect.objectContaining({
      status: 'draft', estimatedRows: 0, estimatedStorageMb: 0, targetStorage: 's3://caller/archive',
    })]);
  });
});
