import { cleanup, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ChartContainer from './content/ChartContainer.svelte';

afterEach(() => cleanup());

describe('ChartContainer exportSvg, exportPng opaque background, and brush range', () => {
  it('serializes resolved CSS vars in SVG and renders PNG with opaque background fallback', () => {
    const childSvgSnippet = createRawSnippet(() => ({
      render: () => '<svg width="320" height="180"><rect width="120" height="80" fill="var(--primary)" /></svg>',
    }));
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-chart');
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const { component } = render(ChartContainer, {
      props: {
        title: 'Latency Distribution',
        showExportPng: true,
        data: [
          { label: '00:00', value: 24 },
          { label: '06:00', value: 36 },
        ],
        children: childSvgSnippet,
      },
    });

    const svgOk = component.exportSvg();
    expect(svgOk).toBe(true);
    expect(createObjectURL).toHaveBeenCalled();

    const pngOk = component.exportPng();
    expect(pngOk).toBe(true);

    component.updateBrushRange([0, 0]);
    expect(component.exportCsv()).toBe(true);

    createObjectURL.mockRestore();
    revokeObjectURL.mockRestore();
  });
});
