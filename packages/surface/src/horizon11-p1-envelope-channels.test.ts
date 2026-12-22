import { describe, expect, it } from 'vitest';
import { defaultSurfaceCatalog } from './catalog.js';
import { polymorphicNestedContainerDefinitions } from './openui-nested-containers.js';
import {
  buildOpenUIV1Message,
  compileSystemPromptFromSpecJson,
  exportOpenUISpecJson,
  extendSurfaceCatalog,
  parseOpenUIV1Message,
  stripOpenUIV1MessagesForLLM,
} from './openui-lang-core.js';
import {
  escapeNotificationHtml,
  projectOpenUIToEmailHtml,
  projectOpenUIToFeishuCardV2,
  projectOpenUIToSlackBlockKit,
  projectOpenUIToTeamsAdaptiveCard,
} from './openui-channels.js';
import { SURFACE_SCHEMA_VERSION, type SurfaceCatalog, type SurfaceSpec, type SurfaceWidgetDefinition } from './types.js';

describe('Horizon-11 P1 (h11-4): OpenUI 1.0 message envelope, immutable catalog.extend, and spec.json', () => {
  it('round-trips buildOpenUIV1Message & parseOpenUIV1Message and holds back partial streaming markers', () => {
    const dsl = `root = Surface("ops", "Ops Overview", [kpi1])\n$region = "ap-east"\nkpi1 = Metric("Latency", "18ms")`;
    const stored = buildOpenUIV1Message({
      content: 'Here is your regional latency overview.',
      dsl,
      context: {
        surfaceId: 'ops',
        params: { region: 'eu-central', limit: 25 },
        dirtyBindings: ['filter.region'],
        revision: 2,
      },
    });

    expect(stored).toContain(']]>openui:content');
    expect(stored).toContain(']]>openui:context');
    expect(stored).toContain(']]>openui:end');

    const midMarker = 'Here is your regional latency overview.\n]]>openu';
    const partialParsed = parseOpenUIV1Message(midMarker, { streaming: true });
    expect(partialParsed.content).toBe('Here is your regional latency overview.');
    expect(partialParsed.heldBackPartialMarker).toBe(true);
    expect(partialParsed.content).not.toContain(']]>');

    const hydrated = parseOpenUIV1Message(stored, { streaming: false });
    expect(hydrated.content).toBe('Here is your regional latency overview.');
    expect(hydrated.dsl).toBe(dsl);
    expect(hydrated.initialState).toEqual({ region: 'eu-central', limit: 25 });
    expect(hydrated.context?.revision).toBe(2);
    expect(hydrated.context?.dirtyBindings).toEqual(['filter.region']);

    const legacy = `Summary ready.\n]]>openui:state\n{"surfaceId":"ops","paramValues":{"region":"us-west"},"program":"root = Surface(\\"ops\\", \\"Ops\\", [])"}\n]]>openui:end`;
    const legacyParsed = parseOpenUIV1Message(legacy);
    expect(legacyParsed.content).toBe('Summary ready.');
    expect(legacyParsed.initialState).toEqual({ region: 'us-west' });
    expect(legacyParsed.dsl).toContain('Surface("ops"');
  });

  it('strips internal ]]>openui:* markers from LLM message history while preserving active $var context', () => {
    const storedAssistant = buildOpenUIV1Message({
      content: 'Rendered regional dashboard.',
      dsl: 'root = Surface("ops", "Ops", [m1])\nm1 = Metric("QPS", "1400")',
      context: { surfaceId: 'ops', params: { region: 'ap-northeast', tier: 'gold' } },
    });

    const cleaned = stripOpenUIV1MessagesForLLM([
      { role: 'user', content: 'Show regional dashboard' },
      { role: 'assistant', content: storedAssistant },
      { role: 'user', content: 'Switch to silver tier' },
    ]);

    expect(cleaned).toHaveLength(3);
    expect(cleaned[1]?.content).not.toContain(']]>openui:');
    expect(cleaned[1]?.content).toContain('```openui');
    expect(cleaned[2]?.content).toContain('[Active UI State (ops): $region="ap-northeast", $tier="gold"]');
    expect(cleaned[2]?.content).toContain('Switch to silver tier');
  });

  it('immutably extends SurfaceCatalog with add/override/remove + container union slots and exports spec.json', () => {
    const richBaseCatalog: SurfaceCatalog = {
      version: defaultSurfaceCatalog.version,
      widgets: [...defaultSurfaceCatalog.widgets, ...polymorphicNestedContainerDefinitions],
    };
    const baseCount = richBaseCatalog.widgets.length;
    const customGauge: SurfaceWidgetDefinition = {
      type: 'custom-gauge',
      description: 'Custom radial SLA gauge',
      dataKind: 'none',
      propsSchema: {
        type: 'object',
        required: ['label', 'percent'],
        properties: {
          label: { type: 'string' },
          percent: { type: 'number' },
        },
        additionalProperties: false,
      },
    };

    const extended = extendSurfaceCatalog(richBaseCatalog, {
      version: '2.1.0-ext',
      add: [customGauge],
      remove: ['callout'],
      slots: {
        'stack-container.widgetIds': ['custom-gauge'],
      },
    });

    expect(richBaseCatalog.widgets.length).toBe(baseCount);
    expect(richBaseCatalog.widgets.some((w) => w.type === 'custom-gauge')).toBe(false);

    expect(extended.version).toBe('2.1.0-ext');
    expect(extended.widgets.some((w) => w.type === 'custom-gauge')).toBe(true);
    expect(extended.widgets.some((w) => w.type === 'callout')).toBe(false);
    expect(extended.slotAllowedWidgetTypes['stack-container.widgetIds']).toContain('custom-gauge');

    const specDoc = exportOpenUISpecJson(extended);
    expect(specDoc.specVersion).toBe('openui-spec/v1');
    expect(specDoc.catalogVersion).toBe('2.1.0-ext');
    expect(specDoc.slotAllowedWidgetTypes['stack-container.widgetIds']).toContain('custom-gauge');

    const prompt = compileSystemPromptFromSpecJson(specDoc, { editMode: true });
    expect(prompt).toContain('Surface');
    expect(prompt).toContain('stack-container.widgetIds');
    expect(prompt).toContain('custom-gauge');
  });
});

describe('Horizon-11 P1 (h11-7): Enterprise multi-channel AST compilers', () => {
  const sampleSpec: SurfaceSpec = {
    schemaVersion: SURFACE_SCHEMA_VERSION,
    catalogVersion: '1.0.0',
    surfaceId: 'slo-alert-42',
    title: 'Gateway Latency Alert <Prod>',
    layout: { type: 'grid', columns: 12 },
    dataSources: [],
    widgets: [
      {
        id: 'm1',
        type: 'stat-card',
        props: { label: 'P99 Latency', value: '412ms', tone: 'danger' },
      },
      {
        id: 'c1',
        type: 'alert-banner',
        props: { title: 'Threshold Exceeded', description: 'ap-east-1 crossed 350ms budget', tone: 'warning' },
      },
      {
        id: 't1',
        type: 'data-table',
        props: {
          title: 'Top Endpoints',
          columns: [
            { field: 'route', label: 'Route' },
            { field: 'p99', label: 'P99' },
          ],
          rows: [
            { route: '/v1/orders', p99: '412ms' },
            { route: '/v1/inventory', p99: '198ms' },
          ],
        },
      },
    ],
  };

  it('compiles SurfaceSpec to Feishu Card v2, Slack Block Kit, Teams Adaptive Card, and safe Email HTML', () => {
    const dashUrl = 'https://localhost:8443/surfaces/slo-alert-42';
    const channelOpts = {
      subtitle: 'Triggered 2m ago',
      dashboardUrl: dashUrl,
      actions: [
        { id: 'ack', label: 'Acknowledge', primary: true },
        { id: 'bad_js', label: 'Unsafe Link', url: 'javascript:alert(1)' },
      ],
    };

    const feishu = projectOpenUIToFeishuCardV2(sampleSpec, channelOpts);
    expect(feishu.schema).toBe('2.0');
    expect(feishu.header.template).toBe('red');
    expect(JSON.stringify(feishu.body.elements)).toContain('412ms');
    expect(JSON.stringify(feishu.body.elements)).not.toContain('javascript:');

    const slack = projectOpenUIToSlackBlockKit(sampleSpec, channelOpts);
    expect(slack.blocks.length).toBeLessThanOrEqual(50);
    expect(JSON.stringify(slack.blocks)).toContain('P99 Latency');
    expect(JSON.stringify(slack.blocks)).toContain('/v1/orders');
    expect(JSON.stringify(slack.blocks)).not.toContain('javascript:');

    const teams = projectOpenUIToTeamsAdaptiveCard(sampleSpec, channelOpts);
    expect(teams.type).toBe('AdaptiveCard');
    expect(teams.version).toBe('1.5');
    expect(JSON.stringify(teams.body)).toContain('412ms');
    expect(JSON.stringify(teams.actions)).toContain(dashUrl);
    expect(JSON.stringify(teams.actions)).not.toContain('javascript:');

    const emailHtml = projectOpenUIToEmailHtml(sampleSpec, channelOpts);
    expect(emailHtml).toContain('<!DOCTYPE html>');
    expect(emailHtml).toContain(escapeNotificationHtml('Gateway Latency Alert <Prod>'));
    expect(emailHtml).not.toContain('<script');
    expect(emailHtml).not.toContain('javascript:');
    expect(emailHtml).toContain(dashUrl);
  });
});
