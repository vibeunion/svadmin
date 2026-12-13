import { describe, expect, test } from 'bun:test';
import {
  buildSelfHealingReport,
  captureGenerativeUIIssues,
  captureGenerativeUIRepairs,
  createDevtoolsCollector,
} from './index';

describe('captureGenerativeUIIssues & captureGenerativeUIRepairs', () => {
  test('classifies policy denials and schema mismatches and integrates with self-healing report', () => {
    const collector = createDevtoolsCollector({ context: { traceId: 'gen-trace-1' } });

    const diagnostics = captureGenerativeUIIssues(
      [
        {
          code: 'field_denied',
          path: '/widgets/0/props/columns/2',
          message: 'Field "salary" is not readable on resource "employees"',
          widgetId: 'emp-table',
        },
        {
          code: 'unknown_widget_type',
          path: '/widgets/1/type',
          message: 'Widget type "3d-pie" is not in catalog',
        },
      ],
      {
        collector,
        surfaceId: 'hr-overview',
        resource: 'employees',
        format: 'surface-dsl',
      },
    );

    expect(diagnostics).toHaveLength(2);
    expect(diagnostics[0]?.code).toBe('surface.field_denied');
    expect(diagnostics[0]?.fix?.kind).toBe('PERMISSION_DENIED');
    expect(diagnostics[1]?.code).toBe('surface.unknown_widget_type');
    expect(diagnostics[1]?.fix?.kind).toBe('SCHEMA_MISMATCH');

    const repairDiag = captureGenerativeUIRepairs(
      [{ code: 'clamped_numeric_bound', path: '/spec/dataSources/0/pageSize', detail: 'Clamped to 25' }],
      { collector, surfaceId: 'hr-overview', format: 'surface-json' },
    );
    expect(repairDiag?.severity).toBe('info');
    expect(collector.snapshot().diagnostics).toHaveLength(3);

    const report = buildSelfHealingReport(collector.snapshot().diagnostics);
    expect(report.hasErrors).toBe(true);
    expect(report.errorCount).toBe(2);
    expect(report.agentPrompt).toContain('deriveAuthorizedSurfacePolicy()');
  });
});
