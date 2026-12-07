import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import MetricGrid from './MetricGrid.svelte';

describe('MetricGrid', () => {
  it('renders section container with column configuration', () => {
    const { container } = render(MetricGrid, {
      props: {
        title: 'Cluster Performance',
        description: 'Real-time metrics for node clusters',
        cols: 3,
      },
    });

    const section = container.querySelector('[data-svadmin-component="MetricGrid"]');
    expect(section).not.toBeNull();
    expect(section?.getAttribute('data-columns')).toBe('3');
    expect(container.textContent).toContain('Cluster Performance');
    expect(container.textContent).toContain('Real-time metrics for node clusters');
  });

  it('renders loading state with skeleton cards', () => {
    const { container } = render(MetricGrid, {
      props: {
        loading: true,
        skeletonCount: 3,
      },
    });

    const loadingRegion = container.querySelector('[data-slot="metric-grid-loading"]');
    expect(loadingRegion).not.toBeNull();
    expect(loadingRegion?.querySelectorAll('.space-y-3').length).toBe(3);
  });

  it('renders empty state placeholder when empty is true', () => {
    const { container } = render(MetricGrid, {
      props: {
        empty: true,
        emptyMessage: 'No monitoring data recorded',
      },
    });

    expect(container.textContent).toContain('No monitoring data recorded');
  });
});
