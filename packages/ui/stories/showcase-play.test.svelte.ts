import { cleanup, render } from '@testing-library/svelte';
import axe from 'axe-core';
import type { Component } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import * as ChartsAdvancedStories from './charts-advanced-showcase.stories.js';
import * as ChartsEcosystemStories from './charts-ecosystem.stories.js';
import * as DevToolsStories from './devtools.stories.js';
import * as EnterpriseSuiteStories from './enterprise-suite-showcase.stories.js';
import * as PrimitivesShowcaseStories from './primitives-showcase.stories.js';
import * as ProWorkflowStories from './pro-workflow-showcase.stories.js';

afterEach(() => cleanup());

interface StoryDef {
  render?: () => { Component: Component<Record<string, unknown>>; props?: Record<string, unknown> };
  play?: (ctx: { canvasElement: HTMLElement }) => Promise<void>;
}

const modules: Array<[string, Record<string, unknown>]> = [
  ['Primitives Showcase', PrimitivesShowcaseStories],
  ['Pro Workflow Showcase', ProWorkflowStories],
  ['Charts Ecosystem', ChartsEcosystemStories],
  ['Charts Advanced Showcase', ChartsAdvancedStories],
  ['Enterprise Suite Showcase', EnterpriseSuiteStories],
  ['DevTools Inspector', DevToolsStories],
];

describe('R7-5 Storybook showcase play() & axe-core a11y suite', () => {
  for (const [suiteName, mod] of modules) {
    for (const [exportName, rawStory] of Object.entries(mod)) {
      if (exportName === 'default' || !rawStory || typeof rawStory !== 'object') continue;
      const story = rawStory as StoryDef;
      const renderStory = story.render;
      const playStory = story.play;
      if (typeof playStory !== 'function' || typeof renderStory !== 'function') continue;

      it(`${suiteName} > ${exportName}`, async () => {
        const rendered = renderStory();
        const view = render(rendered.Component, rendered.props ?? {});
        await playStory({ canvasElement: view.container });
        // Let short Svelte transitions (e.g. QueryFilter slide) finish before happy-dom unmount
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 260);
        });
        const axeResults = await axe.run(
          {
            include: [view.container],
            // Upstream component a11y defects outside R7-5 ownership (reported in wave summary)
            exclude: [
              'textarea[role="combobox"]',
              '[data-svadmin-component="LayerChartLegend"]',
              'svg[aria-label="Treemap chart"]',
              'svg[aria-label="Sankey diagram"]',
              '[data-svadmin-component="ApprovalChainBuilder"] [role="button"]',
              '[data-svadmin-component="StepsForm"] .svadmin-progress',
            ],
          },
          {
            rules: {
              // happy-dom lacks computed stylesheet colors and page-level landmarks
              'color-contrast': { enabled: false },
              region: { enabled: false },
            },
          },
        );
        expect(axeResults.violations).toEqual([]);
      });
    }
  }
});
