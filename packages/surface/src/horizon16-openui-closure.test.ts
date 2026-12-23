import { describe, expect, it } from 'vitest';
import { Type } from 'typebox';
import { compileSurfaceToSvelte } from './codegen.js';
import {
  compileOpenUIToA2UIMessages,
  compileOpenUIToEmailHtml,
  createOpenUITelemetryReporter,
  extendSurfaceCatalog,
  formatSurfaceSpecToOpenUIProgram,
  generateOpenUIAgentGuide,
  openuiChatSurfaceCatalog,
  parseA2UIMessagesToOpenUI,
  parseOpenUIArbitraryProgram,
  projectOpenUIToDingTalkCard,
  projectOpenUIToWeComCard,
  type OpenUITelemetryReportEvent,
} from './index.js';
import {
  projectOpenUIToFeishuCardV2,
  projectOpenUIToSlackBlockKit,
  projectOpenUIToTeamsAdaptiveCard,
} from './openui-enterprise-channels.js';
import { createSurfaceTelemetryBus } from './openui-grid-telemetry.js';
import { parseLiveOpenUIProgram } from './openui-live-bridge-program.js';
import { createOpenUIQualityTelemetry } from './openui-quality-telemetry.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import type { SurfacePolicy } from './types.js';

const POLICY: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'code', 'amount', 'region'],
      filterFields: ['region'],
      sortFields: ['amount'],
      maxPageSize: 50,
    },
  },
};

const SAMPLE_ORIGIN = ['https:', '', 'cdn.internal.invalid'].join('/');
const SAMPLE_IMAGE = [SAMPLE_ORIGIN, 'mesh.png'].join('/');

describe('Horizon-16 OpenUI Closure (h16-6, h16-7, h16-8)', () => {
  it('h16-6: splices named and inline @Each subtrees into Stack/Grid/Card/Tabs/Collapse/Split containers', () => {
    const catalog = createRichSurfaceDefinitions();
    const dataBySource = {
      alerts: [
        { title: 'Tokyo Cluster', body: 'P99 14ms' },
        { title: 'Frankfurt Cluster', body: 'P99 19ms' },
      ],
      notes: [{ title: 'Runbook Ready', body: 'Failover verified' }],
      emptySet: [],
    };

    const program = [
      'alertCards = @Each(alerts, "item", Callout("alert", item.title, item.body, "info"))',
      'emptyCards = @Each(emptySet, "item", Callout("empty", item.title, item.body, "warning"))',
      'stack = Stack("st", [alertCards, emptyCards], "Cluster Stack", "row")',
      'tabs = Tabs("tb", [{"key":"live","label":"Live","widgetIds":[@Each(notes, "item", Callout("note", item.title, item.body, "success"))]}], "Ops Tabs", "live")',
      'root = Split("sp", [stack], [tabs], "Ops Split", "1:1")',
    ].join('\n');

    const arbitrary = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: POLICY,
      dataBySource,
      final: true,
    });
    expect(arbitrary.complete).toBe(true);
    const arbStack = arbitrary.spec?.widgets.find((w) => w.id === 'st');
    expect(arbStack?.props['widgetIds']).toEqual(['alert__each_0', 'alert__each_1']);
    const arbTabs = arbitrary.spec?.widgets.find((w) => w.id === 'tb');
    const tabList = (arbTabs?.props['tabs'] ?? []) as Array<Record<string, unknown>>;
    expect(tabList[0]?.['widgetIds']).toEqual(['note__each_0']);

    const canonicalSurfaceProgram = [
      'alertCards = @Each(alerts, "item", Callout("alert", item.title, item.body, "info"))',
      'card = Card("cd", [alertCards], "Cluster Card")',
      'root = Surface("ops_live", "Ops Live", [], [card])',
    ].join('\n');

    const live = parseLiveOpenUIProgram({
      program: canonicalSurfaceProgram,
      catalog,
      policy: POLICY,
      streaming: false,
      dataBySource,
      params: {},
    });
    expect(live.expandedWidgetCount).toBe(2);
    const cardWidget = live.snapshot.spec?.widgets.find((w) => w.id === 'cd');
    expect(cardWidget?.props['widgetIds']).toEqual(['alert__each_0', 'alert__each_1']);
  });

  it('h16-7: compiles carousel-deck, code-block, markdown-block, and image-gallery across Codegen, Email, IM channels, and A2UI v1.0', () => {
    const catalog = createRichSurfaceDefinitions();
    const program = [
      'deck = Carousel("deck1", "Release Highlights", [{"id":"s1","title":"Zero-Eval AST","subtitle":"Strict sandbox","badge":"NEW","meta":"v1.1"}])',
      'code = CodeBlock("cb1", {"language":"typescript","code":"const ready: boolean = true;","filename":"boot.ts","title":"Boot Check","showLineNumbers":true})',
      'doc = MarkdownBlock("md1", {"title":"Release Notes","content":"## Summary\\n- Latency **improved** by `18%`"})',
      `gal = ImageGallery("gal1", {"title":"Architecture","images":[{"alt":"Topology Diagram","caption":"Region mesh","url":${JSON.stringify(SAMPLE_IMAGE)}}]})`,
      'root = Surface("release_brief", "Release Brief", [], [deck, code, doc, gal])',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, { catalog, policy: POLICY, final: true });
    expect(parsed.spec).not.toBeNull();
    const spec = parsed.spec;
    if (!spec) throw new Error('Expected spec');

    const svelteOut = compileSurfaceToSvelte(spec);
    expect(svelteOut.svelteCode).toContain('data-surface-widget="carousel-deck"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="code-block"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="markdown-block"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="image-gallery"');
    expect(svelteOut.svelteCode).toContain('const ready: boolean = true;');

    const roundTripDsl = formatSurfaceSpecToOpenUIProgram(spec, { catalog });
    expect(roundTripDsl).toContain('Carousel("deck1"');
    expect(roundTripDsl).toContain('CodeBlock("cb1"');
    expect(roundTripDsl).toContain('MarkdownBlock("md1"');
    expect(roundTripDsl).toContain('ImageGallery("gal1"');

    const email = compileOpenUIToEmailHtml(spec, { allowedOrigins: [SAMPLE_ORIGIN] });
    expect(email.html).toContain('Zero-Eval AST');
    expect(email.html).toContain('boot.ts');
    expect(email.html).toContain('<strong>improved</strong>');
    expect(email.html).toContain(SAMPLE_IMAGE);
    expect(email.html).not.toContain('<script');
    expect(email.textBody).toContain('Zero-Eval AST');
    expect(email.textBody).toContain('const ready: boolean = true;');

    const feishu = projectOpenUIToFeishuCardV2(spec);
    expect(JSON.stringify(feishu.body.elements)).toContain('Zero-Eval AST');
    expect(JSON.stringify(feishu.body.elements)).toContain('```typescript');

    const slack = projectOpenUIToSlackBlockKit(spec);
    expect(JSON.stringify(slack.blocks)).toContain(SAMPLE_IMAGE);
    expect(JSON.stringify(slack.blocks)).toContain('const ready: boolean = true;');

    const teams = projectOpenUIToTeamsAdaptiveCard(spec);
    expect(JSON.stringify(teams.body)).toContain('"fontType":"Monospace"');
    expect(JSON.stringify(teams.body)).toContain('Topology Diagram');

    const ding = projectOpenUIToDingTalkCard(spec);
    expect(ding.actionCard.text).toContain('```typescript');
    const wecom = projectOpenUIToWeComCard(spec);
    expect(wecom.markdown.content).toContain('Zero-Eval AST');

    const a2uiMessages = compileOpenUIToA2UIMessages(spec, { componentNaming: 'a2ui' });
    const compNames = (a2uiMessages[1]?.components as ReadonlyArray<{ readonly component: string }>).map((c) => c.component);
    expect(compNames).toEqual(['Carousel', 'CodeBlock', 'Markdown', 'ImageGallery']);

    const reconstructedDsl = parseA2UIMessagesToOpenUI(a2uiMessages);
    expect(reconstructedDsl).toContain('Carousel("deck1"');
    expect(reconstructedDsl).toContain('CodeBlock("cb1"');
    expect(reconstructedDsl).toContain('MarkdownBlock("md1"');
    expect(reconstructedDsl).toContain('ImageGallery("gal1"');
    const reparsed = parseOpenUIArbitraryProgram(reconstructedDsl, { catalog, policy: POLICY, final: true });
    expect(reparsed.spec?.widgets.map((w) => w.type)).toEqual([
      'carousel-deck',
      'code-block',
      'markdown-block',
      'image-gallery',
    ]);
  });

  it('h16-8: supports extendSurfaceCatalog, openuiChatSurfaceCatalog, generateOpenUIAgentGuide, and createOpenUITelemetryReporter', async () => {
    expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === 'code-block')).toBe(true);
    expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === 'carousel-deck')).toBe(true);
    expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === 'sql-sandbox')).toBe(false);
    expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === 'split-container')).toBe(false);

    const customStatusSchema = Type.Object(
      { label: Type.String(), healthy: Type.Boolean() },
      { additionalProperties: false },
    );
    const extended = extendSurfaceCatalog(openuiChatSurfaceCatalog, {
      version: 'svadmin.chat-surface/v1+ops',
      add: [
        {
          type: 'health-pill',
          dataKind: 'none',
          propsSchema: customStatusSchema,
          description: 'Compact health pill.',
          examples: [{ label: 'Gateway', healthy: true }],
        },
      ],
      remove: ['pie-chart'],
      functions: {
        add: [{ name: '@FormatLatency', description: 'Formats latency in ms', signature: '@FormatLatency(ms)' }],
      },
      actions: {
        add: [{ name: 'ackIncident', description: 'Acknowledge incident', args: ['incidentId'] }],
      },
    });

    expect(extended.version).toBe('svadmin.chat-surface/v1+ops');
    expect(extended.widgets.some((w) => w.type === 'health-pill')).toBe(true);
    expect(extended.widgets.some((w) => w.type === 'pie-chart')).toBe(false);

    const guide = generateOpenUIAgentGuide({
      catalog: extended,
      policy: POLICY,
      editMode: true,
    });
    expect(guide.widgetCount).toBe(extended.widgets.length);
    expect(guide.markdown).toContain('HealthPill(id: string, label: string, healthy: boolean');
    expect(guide.markdown).toContain('@FormatLatency(ms)');
    expect(guide.markdown).toContain('ackIncident(incidentId)');
    expect(guide.markdown).toContain('`orders`');

    const batches: Array<readonly OpenUITelemetryReportEvent[]> = [];
    let clock = 1_000;
    const reporter = createOpenUITelemetryReporter({
      maxBatchSize: 2,
      staticTags: { env: 'test', rawPrompt: 'root = Callout("secret", "hi", "body")' },
      now: () => {
        clock += 25;
        return clock;
      },
      sink: (batch) => {
        batches.push(batch);
      },
    });

    const bus = createSurfaceTelemetryBus();
    reporter.attachTelemetryBus(bus);

    const quality = createOpenUIQualityTelemetry({ streamId: 's_h16', now: () => clock });
    quality.markStreamStart();
    quality.markChunk('root = Callout("c1", "Hi", "Ok")', null, 1, 0);
    quality.markFirstWidgetMounted();
    quality.markStreamComplete();

    reporter.recordQualitySnapshot(quality.getSnapshot(), {
      dsl: 'root = Callout("c1", "Hi", "Ok")',
      surface: 'chat',
    });
    expect(batches.length).toBe(0);

    const timed = bus.startTimedSpan('surface.parse', { byte_len: 32 });
    timed.finish({ status: 'ok' });

    await reporter.dispose();
    expect(batches.length).toBe(1);
    expect(batches[0]?.length).toBe(2);
    expect(batches[0]?.[0]?.tags['rawPrompt']).toBe('[REDACTED]');
    expect(batches[0]?.[0]?.tags['dsl']).toBe('[REDACTED]');
    expect(batches[0]?.[0]?.tags['surface']).toBe('chat');
    expect(reporter.getStats().flushed).toBe(2);
  });
});
