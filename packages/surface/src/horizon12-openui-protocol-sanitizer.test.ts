import { describe, expect, it } from 'vitest';
import { defaultSurfaceCatalog } from './catalog.js';
import { polymorphicNestedContainerDefinitions } from './openui-nested-containers.js';
import {
  buildOpenUIV1Message,
  compileSystemPromptFromSpecJson,
  defineOpenUIFunction,
  exportOpenUISpecJson,
  extendSurfaceCatalog,
  mergeOpenUIStatements,
  parseOpenUIV1Message,
  sanitizeOpenUIInFlightLines,
  stripOpenUIV1MessagesForLLM,
} from './openui-lang-core.js';
import {
  createOpenUIComputedCall,
  evaluateOpenUIComputed,
  evaluateOpenUIValue,
  type OpenUIComputedDiagnosticEvent,
} from './openui-expressions.js';
import type { SurfaceCatalog, SurfaceWidgetDefinition } from './types.js';

describe('Horizon-12 P0 (h12-3 & h12-4): OpenUI 1.0/1.1 envelope edge cases, catalog extensions & line sanitizer', () => {
  it('parses and builds parameterized ]]>openui:content?library=<id>%40<ver> headers, inline splits, last-wins, and unknown sections', () => {
    const built = buildOpenUIV1Message({
      content: 'Regional revenue summary ready.',
      dsl: 'root = Surface("rev", "Revenue", [], [kpi1])\nkpi1 = StatCard("ARR", "$4.2M")',
      library: { id: '@svadmin/surface', version: '0.29.0' },
      context: {
        surfaceId: 'rev',
        params: { quarter: 'Q4' },
        diagnostics: [
          {
            code: 'unknown-function',
            statementId: 'kpi1',
            message: 'Unknown computed function "@FmtMoney"',
            hint: 'Did you mean @FormatCurrency?',
          },
        ],
      },
    });

    expect(built).toContain(']]>openui:content?library=%40svadmin%2Fsurface%400.29.0');
    const parsed = parseOpenUIV1Message(built);
    expect(parsed.content).toBe('Regional revenue summary ready.');
    expect(parsed.library).toEqual({
      raw: '@svadmin/surface@0.29.0',
      id: '@svadmin/surface',
      version: '0.29.0',
    });
    expect(parsed.initialState).toEqual({ quarter: 'Q4' });
    expect(parsed.context?.diagnostics).toHaveLength(1);
    expect(parsed.context?.diagnostics?.[0]?.hint).toBe('Did you mean @FormatCurrency?');

    // Inline marker without preceding newline + multi-content last-wins + unknown extension section skipped
    const rawEdgeEnvelope = [
      'Inline prose before marker]]>openui:content?library=ops-ui%401.0.0',
      'root = Surface("ops", "Draft v1", [], [old_kpi])',
      ']]>openui:telemetry',
      '{"latencyMs":48,"tokens":192}',
      ']]>openui:content?library=ops-ui%401.1.0',
      'root = Surface("ops", "Final v2", [], [final_kpi])',
      'final_kpi = StatCard("Healthy Nodes", "128")',
      ']]>openui:citations',
      '[{"id":"doc-1"}]',
      ']]>openui:context',
      '{"surfaceId":"ops","params":{"cluster":"tokyo-1"}}',
      ']]>openui:end',
    ].join('\n');

    const edgeParsed = parseOpenUIV1Message(rawEdgeEnvelope);
    expect(edgeParsed.content).toBe('Inline prose before marker');
    expect(edgeParsed.library).toEqual({
      raw: 'ops-ui@1.1.0',
      id: 'ops-ui',
      version: '1.1.0',
    });
    expect(edgeParsed.dsl).toContain('Final v2');
    expect(edgeParsed.dsl).not.toContain('Draft v1');
    expect(edgeParsed.dsl).not.toContain('latencyMs');
    expect(edgeParsed.initialState).toEqual({ cluster: 'tokyo-1' });
  });

  it('injects structured prior-turn diagnostic errors + hints in stripOpenUIV1MessagesForLLM and prunes lhs = null refs', () => {
    const assistantMsg = buildOpenUIV1Message({
      content: 'Generated SLA view.',
      dsl: 'root = Surface("sla", "SLA", [], [m1])\nm1 = StatCard("Uptime", "99.98%")',
      context: {
        surfaceId: 'sla',
        params: { env: 'prod' },
        diagnostics: [
          {
            code: 'type-mismatch',
            statementId: 'm2',
            message: 'Expected numeric series in Chart.values',
            hint: 'Pass @Pluck(q_metrics, "p99") instead of raw string label',
          },
        ],
      },
    });

    const history = stripOpenUIV1MessagesForLLM([
      { role: 'user', content: 'Build SLA dashboard' },
      { role: 'assistant', content: assistantMsg },
      { role: 'user', content: 'Add latency chart' },
    ]);

    expect(history[1]?.content).not.toContain(']]>openui:');
    expect(history[2]?.content).toContain('[Active UI State (sla): $env="prod"]');
    expect(history[2]?.content).toContain('[Prior OpenUI Diagnostics — Repair in Next Delta]');
    expect(history[2]?.content).toContain('[type-mismatch] on m2');
    expect(history[2]?.content).toContain('Hint: Pass @Pluck(q_metrics, "p99")');

    // Incremental `lhs = null` deletion prunes both root and nested container arrays
    const baseProgram = [
      'root = Surface("ops", "Ops", [], [stack1])',
      'stack1 = StackContainer("row", [kpi1, kpi2])',
      'kpi1 = StatCard("RPS", "2400")',
      'kpi2 = StatCard("Errors", "0")',
    ].join('\n');

    const merged = mergeOpenUIStatements(baseProgram, 'kpi2 = null; // remove obsolete metric');
    expect(merged.deletedIdentifiers).toEqual(['kpi2']);
    expect(merged.mergedProgram).not.toContain('kpi2 = StatCard');
    expect(merged.mergedProgram).toContain('stack1 = StackContainer("row", [kpi1])');
  });

  it('extends catalog with functions.add, actions.add, shorthand slot keys, and safety guards on root/sole-slot removal', () => {
    const richCatalog: SurfaceCatalog = {
      version: '1.0.0',
      widgets: [...defaultSurfaceCatalog.widgets, ...polymorphicNestedContainerDefinitions],
    };

    const customSpark: SurfaceWidgetDefinition = {
      type: 'custom-spark',
      description: 'Inline sparkline metric tile',
      dataKind: 'none',
      propsSchema: {
        type: 'object',
        required: ['label'],
        properties: { label: { type: 'string' } },
        additionalProperties: false,
      },
    };

    const fmtBps = defineOpenUIFunction({
      name: '@FormatBps',
      description: 'Formats basis points delta (e.g. +45 bps).',
      fn: (args) => `${Number(args[0] ?? 0)} bps`,
    });

    const extended = extendSurfaceCatalog(richCatalog, {
      version: '1.2.0',
      add: [customSpark],
      // Shorthand single-slot container key ('stack-container' -> 'stack-container.widgetIds')
      slots: {
        'stack-container': ['custom-spark'],
      },
      functions: {
        add: [fmtBps],
      },
      actions: {
        add: [
          {
            name: '@TriggerIncidentRunbook',
            description: 'Dispatches incident runbook automation',
            args: ['incidentId', 'severity'],
          },
        ],
      },
    });

    expect(extended.slotAllowedWidgetTypes['stack-container.widgetIds']).toContain('custom-spark');
    expect(extended.customFunctions).toHaveLength(1);
    expect(extended.customActions).toHaveLength(1);

    const spec = exportOpenUISpecJson(extended);
    expect(spec.customFunctions[0]?.name).toBe('@FormatBps');
    expect(spec.customActions[0]?.name).toBe('@TriggerIncidentRunbook');

    const compiledPrompt = compileSystemPromptFromSpecJson(spec, { editMode: true });
    expect(compiledPrompt).toContain('### Custom Computed Functions');
    expect(compiledPrompt).toContain('@FormatBps');
    expect(compiledPrompt).toContain('### Custom Actions');
    expect(compiledPrompt).toContain('@TriggerIncidentRunbook(incidentId, severity)');

    // Guard 1: Cannot remove Surface / root
    expect(() => extendSurfaceCatalog(extended, { remove: ['Surface'] })).toThrow(/reserved root "Surface"/u);

    // Guard 2: Cannot remove sole remaining allowed widget type from a populated container slot
    expect(() => extendSurfaceCatalog(extended, { remove: ['custom-spark'] })).toThrow(
      /empties sole allowed widget types for container slot "stack-container\.widgetIds"/u,
    );
  });

  it('gracefully returns null + unknown-function diagnostic with suggestion hint for unknown @CustomFn', () => {
    const diagnostics: OpenUIComputedDiagnosticEvent[] = [];
    const call = createOpenUIComputedCall('@FormatCurreny', [1280, 'USD']);
    const value = evaluateOpenUIValue(call, {
      onDiagnostic: (d) => diagnostics.push(d),
    });

    expect(value).toBeNull();
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]?.code).toBe('unknown-function');
    expect(diagnostics[0]?.fn).toBe('@FormatCurreny');

    const exactSuggest: OpenUIComputedDiagnosticEvent[] = [];
    expect(
      evaluateOpenUIComputed('@FormatCurrencyCustom', [100], {
        onDiagnostic: (d) => exactSuggest.push(d),
      }),
    ).toBeNull();
    expect(exactSuggest[0]?.hint).toContain('@FormatCurrency');
  });

  it('repairs broken small-model lines in-flight without modifying valid OpenUI statements', () => {
    const validRoot = 'root = Surface("sales", "Sales Pulse", [q_sales], [kpi1, tbl1])';
    const validState = '$region = "APAC"';
    const rawSmallModelOutput = [
      validRoot,
      validState,
      "- const q_sales := Query('orders', { region: '$region', active: True, deleted: None, });",
      "2. kpi1 = StatCard('Net Revenue', '$1.28M', 'up', );",
      'tbl1 = DataTable("Orders", q_sales, [{"field": "id", "label": "Order ID"}',
    ].join('\n');

    const sanitized = sanitizeOpenUIInFlightLines(rawSmallModelOutput, { streaming: false });
    expect(sanitized.hadRepairs).toBe(true);
    expect(sanitized.repairs).toHaveLength(3);

    const outLines = sanitized.program.split('\n');
    // Valid lines remain 100% untouched byte-for-byte
    expect(outLines[0]).toBe(validRoot);
    expect(outLines[1]).toBe(validState);
    // Repaired lines become valid OpenUI Lang
    expect(outLines[2]).toBe(
      'q_sales = Query("orders", { "region": "$region", "active": true, "deleted": null})',
    );
    expect(outLines[3]).toBe('kpi1 = StatCard("Net Revenue", "$1.28M", "up")');
    expect(outLines[4]).toBe('tbl1 = DataTable("Orders", q_sales, [{"field": "id", "label": "Order ID"}])');
  });
});
