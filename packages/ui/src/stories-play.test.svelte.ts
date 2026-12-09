import { cleanup, render } from '@testing-library/svelte';
import type { Component } from 'svelte';
import { afterEach, describe, it } from 'vitest';
import * as Wave2324Stories from '../stories/wave23-24-controls.stories.js';
import * as Wave29Stories from '../stories/wave29-primitives.stories.js';
import * as DisplayExtrasStories from '../stories/display-navigation-extras.stories.js';
import * as ProTableFormStories from '../stories/pro-table-form.stories.js';
import * as ChartsShowcaseStories from '../stories/charts-showcase.stories.js';
import * as BatchProStories from '../stories/batch2-6-pro-charts.stories.js';
import * as DataPrimitivesStories from '../stories/data-primitives-showcase.stories.js';

afterEach(() => cleanup());

interface StoryDef {
  render?: () => { Component: Component<Record<string, unknown>>; props?: Record<string, unknown> };
  play?: (ctx: { canvasElement: HTMLElement }) => Promise<void>;
}

const modules: Array<[string, Record<string, unknown>]> = [
  ['Wave 23-24 Controls', Wave2324Stories],
  ['Wave 29 Primitives', Wave29Stories],
  ['Display & Navigation Extras', DisplayExtrasStories],
  ['Pro Table & Form', ProTableFormStories],
  ['Charts Showcase', ChartsShowcaseStories],
  ['Batch 2-6 Pro & Access', BatchProStories],
  ['Data & Form Primitives', DataPrimitivesStories],
];

describe('Storybook play() assertions CI runner', () => {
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
      });
    }
  }
});
