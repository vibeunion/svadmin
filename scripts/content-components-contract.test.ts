import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { metricBlockRecipe as metricRecipe } from '../packages/ui/src/recipes';

const root = resolve(import.meta.dir, '..');
const contentDir = join(root, 'packages/ui/src/components/content');
const components = [
  'ContentPageShell.svelte', 'ContentPageHeader.svelte', 'SectionHeader.svelte',
  'PageToolbar.svelte', 'WorkspaceLayout.svelte', 'WorkspaceStageStepper.svelte',
  'WorkspaceActionBar.svelte', 'WorkspaceTabBar.svelte', 'WorkspaceInspector.svelte', 'WorkspaceSplitPane.svelte', 'SettingsGroup.svelte',
  'SettingsFieldRow.svelte', 'MetricBlock.svelte', 'DescriptionList.svelte',
  'StatusBadge.svelte', 'FilterToolbar.svelte', 'DataState.svelte',
  'ProjectCard.svelte', 'TeamCard.svelte', 'FileList.svelte',
  'IntegrationCard.svelte', 'ApiKeyList.svelte', 'SecurityEventTable.svelte',
  'MemberList.svelte', 'ImportDropzone.svelte', 'NetworkUserCard.svelte',
  'NetworkTable.svelte', 'OtpInput.svelte', 'TwoFactorStepper.svelte',
  'SystemErrorState.svelte', 'FeedbackNotice.svelte', 'StatusTabs.svelte',
  'AuditTimeline.svelte', 'MediaThumbnail.svelte',
];

describe('Admin UI content component contract', () => {
  it('ships every reference-family primitive as a typed Svelte component', () => {
    for (const name of components) {
      expect(existsSync(join(contentDir, name))).toBe(true);
      expect(readFileSync(join(contentDir, name), 'utf8')).toContain('$props');
    }
  });

  it('keeps the public export surface explicit', () => {
    const index = readFileSync(join(root, 'packages/ui/src/index.ts'), 'utf8');
    // OtpInput moved to a richer root-level implementation; the content wrapper
    // remains available for direct imports.
    const canonicalPaths = new Map([['OtpInput', './components/OtpInput.svelte']]);
    for (const name of components.map((entry) => entry.replace('.svelte', ''))) {
      expect(index).toContain(canonicalPaths.get(name) ?? './components/content/' + name + '.svelte');
    }
    expect(index).toContain("export type { WorkspaceActionBarTone } from './components/content/WorkspaceActionBar.svelte';");
    expect(index).toContain("export type { WorkspaceTabItem } from './components/content/WorkspaceTabBar.svelte';");
    expect(index).toContain("export type { DescriptionItem } from './components/content/DescriptionList.svelte';");
    expect(index).toContain("export type { Status } from './components/content/StatusBadge.svelte';");
    expect(index).toContain("export type { StatusTabItem } from './components/content/StatusTabs.svelte';");
    expect(index).toContain("export type { MetricTrendTone } from './components/content/MetricBlock.svelte';");
    expect(index).toContain("export type { NetworkUser, NetworkMetric } from './components/content/NetworkUserCard.svelte';");
    expect(index).toContain("export type { NetworkColumn } from './components/content/NetworkTable.types.js';");
    expect(index).toContain("export type { TimelineItem } from './components/content/AuditTimeline.svelte';");
    expect(index).toContain("export type { MediaThumbnailSize, MediaThumbnailFit } from './components/content/MediaThumbnail.svelte';");
  });

  it('keeps reusable copy and metric meaning explicit for localized examples', () => {
    const dataState = readFileSync(join(contentDir, 'DataState.svelte'), 'utf8');
    const filterToolbar = readFileSync(join(contentDir, 'FilterToolbar.svelte'), 'utf8');
    const metricBlock = readFileSync(join(contentDir, 'MetricBlock.svelte'), 'utf8');
    const dataLists = ['ApiKeyList.svelte', 'MemberList.svelte', 'FileList.svelte', 'SecurityEventTable.svelte', 'NetworkTable.svelte'];

    expect(dataState).toContain('retryLabel');
    expect(dataState).toContain('loadingLabel');
    expect(filterToolbar).toContain('clearLabel');
    expect(metricBlock).toContain('MetricTrendTone');
    expect(metricBlock).toContain("import { metricBlockRecipe as metricBlock, type MetricBlockClassNames } from '../../recipes.js'");
    expect(metricBlock).toContain('$derived(metricBlock({ trendTone, classNames }))');
    // Follow actual recipe definitions through to public theme tokens instead of
    // requiring an old, uncompiled utility-class string in the Svelte source.
    expect(metricRecipe({ trendTone: 'positive' }).trend).toContain('text-success');
    expect(metricRecipe({ trendTone: 'negative' }).trend).toContain('text-destructive');
    expect(metricRecipe({ trendTone: 'warning' }).trend).toContain('text-warning-foreground');
    expect(metricRecipe({ trendTone: 'neutral' }).trend).toContain('text-muted-foreground');
    for (const name of dataLists) expect(readFileSync(join(contentDir, name), 'utf8')).toContain('<DataState');
  });

  it('uses semantic tokens and bounded primitives instead of a second palette', () => {
    const sources = components.map(name => readFileSync(join(contentDir, name), 'utf8'));
    // The moved style definitions remain subject to the same palette gate.
    sources.push(readFileSync(join(root, 'packages/ui/src/recipes.ts'), 'utf8'));
    for (const source of sources) {
      expect(source).not.toMatch(/#[0-9a-f]{3,8}\b/i);
      expect(source).not.toMatch(/\b(?:rgb|rgba|hsl|hsla|oklab|oklch)\(/i);
      expect(source).not.toContain('!important');
    }
  });

  it('keeps persistent feedback actionable and excludes success banners', () => {
    const source = readFileSync(join(contentDir, 'FeedbackNotice.svelte'), 'utf8');
    expect(source).toContain("export type FeedbackNoticeTone = 'info' | 'warning' | 'danger';");
    expect(source).not.toContain("'success'");
    expect(source).toContain("priority === 'blocking'");
    expect(source).toContain('role={isBlocking');
  });
});
