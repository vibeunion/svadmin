import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { createChartsSurfaceDefinitions } from './charts-definitions.js';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_STDLIB_FUNCTIONS,
  coalesceOpenUIValues,
  computeFunnelStageMetrics,
  evaluateOpenUIComputed,
  evaluateOpenUIValue,
  formatOpenUICompact,
  formatOpenUICurrency,
  formatOpenUINumber,
  formatOpenUIPercent,
  generateOpenUIAgentGuide,
  parseOpenUIArbitraryProgram,
  truncateOpenUIText,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import type { SurfacePolicy } from './types.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-18 Lane 2: Generative Executive Summary Widgets & Zero-Eval OpenUI Stdlib', () => {
  it('enforces zero <style> block in ExecutiveSummarySurfaceWidget and composes cleanly with Charts definitions without type collision', () => {
    const src = readFileSync(
      join(currentDir, './components/ExecutiveSummarySurfaceWidget.svelte'),
      'utf8',
    );
    expect(src).not.toContain('<style');

    const richDefs = createRichSurfaceDefinitions();
    const combinedWithCharts = createChartsSurfaceDefinitions(richDefs);
    const widgetTypes = new Set(combinedWithCharts.widgets.map((w) => w.type));
    expect(widgetTypes.has('description-list')).toBe(true);
    expect(widgetTypes.has('stat-group')).toBe(true);
    expect(widgetTypes.has('conversion-funnel')).toBe(true);
    expect(widgetTypes.has('progress-list')).toBe(true);
    expect(widgetTypes.has('funnel-chart')).toBe(true);

    const richRenderCatalog = createRichSurfaceCatalog();
    expect(richRenderCatalog.widgets.some((w) => w.type === 'stat-group')).toBe(true);
  });

  it('parses OpenUI Lang programs for DescriptionList, StatGroup, ConversionFunnel, and ProgressList and compiles to Svelte 5 & 8-platform channels (h18-6 & h18-7)', () => {
    const catalog = createRichSurfaceDefinitions();
    const dsl = [
      'kpis = StatGroup("sg1", {"title":"Revenue Pulse","columns":3,"items":[{"label":"MRR","value":"$142.8k","delta":"+14.2%","trend":"up","tone":"success"},{"label":"NRR","value":"118%","delta":"+2.1%","trend":"up","tone":"info"}]})',
      'detail = DescriptionList("dl1", {"title":"Settlement Summary","columns":2,"bordered":true,"items":[{"label":"Batch ID","value":"SET-2026-99","copyable":true},{"label":"Status","value":"Cleared","badge":"OK","tone":"success"}]})',
      'funnel = ConversionFunnel("cf1", {"title":"Enterprise Funnel","showConversionRate":true,"stages":[{"stage":"Leads","value":1000,"tone":"info"},{"stage":"Trials","value":400,"tone":"info"},{"stage":"Closed","value":120,"tone":"success"}]})',
      'quotas = ProgressList("pl1", {"title":"Capacity Quotas","items":[{"label":"GPU Pool","value":82,"max":100,"unit":"%","tone":"warning","statusText":"High"},{"label":"Storage","value":36,"max":100,"unit":"%","tone":"success"}]})',
      'Stack("exec_root", [kpis, detail, funnel, quotas], "Executive Brief", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(dsl, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const svelteArtifact = compileSurfaceToSvelte(parsed.spec, {
      componentName: 'ExecutiveBriefSurface',
    });
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="stat-group"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="description-list"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="conversion-funnel"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="progress-list"');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const discordContent = JSON.stringify(discord.components);
    expect(discordContent).toContain('MRR: $142.8k');
    expect(discordContent).toContain('Leads (1000) -> Trials (400) -> Closed (120)');

    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    expect(telegram.text).toContain('<b>Revenue Pulse</b>');
    expect(telegram.text).toContain('GPU Pool: 82%');

    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(whatsapp.interactive.body.text).toContain('Settlement Summary');
  });

  it('renders DescriptionList copy interaction, StatGroup deltas, ConversionFunnel stage metrics, and ProgressList progressbars (h18-6 & h18-7)', async () => {
    const metrics = computeFunnelStageMetrics([
      { stage: 'Visited', value: 1000 },
      { stage: 'Activated', value: 250 },
      { stage: 'Paid', value: 50 },
    ]);
    expect(metrics).toHaveLength(3);
    expect(metrics[0]?.overallRatePercent).toBe(100);
    expect(metrics[0]?.stepRatePercent).toBeNull();
    expect(metrics[1]?.overallRatePercent).toBe(25);
    expect(metrics[1]?.stepRatePercent).toBe(25);
    expect(metrics[2]?.overallRatePercent).toBe(5);
    expect(metrics[2]?.stepRatePercent).toBe(20);

    const catalog = createRichSurfaceCatalog();
    const dsl = [
      'dl = DescriptionList("dl-1", {"title":"Deal Sheet","columns":2,"items":[{"label":"Contract","value":"CTR-901","copyable":true},{"label":"Tier","value":"Enterprise","badge":"Active","tone":"success"}]})',
      'sg = StatGroup("sg-1", {"title":"Core KPIs","items":[{"label":"GMV","value":"$1.8M","delta":"+19%","trend":"up","tone":"success"},{"label":"Latency","value":"24ms","delta":"-4ms","trend":"down","tone":"info"}]})',
      'cf = ConversionFunnel("cf-1", {"title":"Signup Funnel","showConversionRate":true,"stages":[{"stage":"Landing","value":500,"tone":"info"},{"stage":"Checkout","value":125,"tone":"success"}]})',
      'pl = ProgressList("pl-1", {"title":"SLA Quotas","items":[{"label":"Memory","value":64,"max":128,"unit":"GB","tone":"info","statusText":"Nominal"}]})',
      'Stack("exec-demo", [dl, sg, cf, pl], "Executive Canvas", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(dsl, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      policy: TEST_POLICY,
      catalog,
    });

    expect(view.getByTestId('surface-description-list').textContent).toContain('CTR-901');
    const copyBtn = view.getByTestId('surface-description-copy-0');
    await fireEvent.click(copyBtn);
    expect(copyBtn.textContent).toContain('Copied');

    expect(view.getAllByTestId('surface-stat-group-item')).toHaveLength(2);
    expect(view.getByTestId('surface-stat-group').textContent).toContain('+19%');

    expect(view.getByTestId('surface-conversion-funnel').textContent).toContain('25%');

    expect(view.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50');
    expect(view.getByTestId('surface-progress-list').textContent).toContain('64GB / 128GB');
  });

  it('evaluates zero-eval OpenUI formatting & control-flow stdlib functions (@FormatNumber, @FormatCurrency, @FormatPercent, @FormatCompact, @Coalesce, @If, @Truncate) (h18-8)', () => {
    expect(BUILTIN_STDLIB_FUNCTIONS).toHaveLength(7);
    expect(formatOpenUINumber(1284500.456, 2, 'en-US')).toBe('1,284,500.46');
    expect(formatOpenUICurrency(48200, 'USD', 'en-US', 0)).toBe('$48,200');
    expect(formatOpenUIPercent(0.1842, 1, '1')).toBe('18.4%');
    expect(formatOpenUIPercent(84.26, 1, '100')).toBe('84.3%');
    expect(formatOpenUICompact(1_420_000, 'en-US')).toBe('1.4M');
    expect(coalesceOpenUIValues([null, '', 'Fallback Region', 'Ignored'])).toBe('Fallback Region');
    expect(truncateOpenUIText('Declarative OpenUI Surface Runtime', 11, '...')).toBe('Declarative...');

    const ctx = {
      data: {
        summary: { revenue: 98500, growth: 0.236, nickname: '' },
      },
      params: { vip: true, region: 'APAC' },
    };

    expect(evaluateOpenUIComputed('@FormatCurrency', ['summary.revenue', 'USD', 'en-US', 0], ctx)).toBe('$98,500');
    expect(evaluateOpenUIComputed('@FormatPercent', ['summary.growth', 1], ctx)).toBe('23.6%');
    expect(evaluateOpenUIComputed('@Coalesce', ['summary.nickname', '$region', 'Global'], ctx)).toBe('APAC');
    expect(evaluateOpenUIComputed('@If', ['$vip', 'Priority SLA', 'Standard SLA'], ctx)).toBe('Priority SLA');
    expect(evaluateOpenUIValue('@Truncate("Enterprise Operations Center", 10)', ctx)).toBe('Enterprise…');

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('@FormatCurrency');
    expect(guide.markdown).toContain('@Coalesce');
    expect(guide.markdown).toContain('@If');
  });
});
