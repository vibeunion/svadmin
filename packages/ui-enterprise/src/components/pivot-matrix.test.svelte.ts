import { describe, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/svelte';
import { renderWithI18n } from '../../../ui/test/fixtures/render-with-i18n';
import PivotMatrix from './PivotMatrix.svelte';

describe('PivotMatrix component suite', () => {
  const sampleData = [
    { region: '华东', dept: '企业软件', quarter: 'Q1', revenue: 1200 },
    { region: '华东', dept: '硬件设备', quarter: 'Q1', revenue: 800 },
    { region: '华东', dept: '企业软件', quarter: 'Q2', revenue: 1500 },
    { region: '华南', dept: '企业软件', quarter: 'Q1', revenue: 900 }
  ];

  it('renders cross table headers and dimensions in ZH and EN', async () => {
    const view = renderWithI18n(PivotMatrix, {
      data: sampleData,
      title: '多维交叉透视分析'
    }, 'zh-CN');

    expect(view.getByText('多维交叉透视分析')).toBeTruthy();
    expect(view.getByText('Q1')).toBeTruthy();
    expect(view.getByText('Q2')).toBeTruthy();
    expect(view.getByText('行汇总')).toBeTruthy();
    expect(view.getByText('列汇总')).toBeTruthy();

    await view.wrapper.setLocale('en');
    expect(view.getByText('Row Total')).toBeTruthy();
    expect(view.getByText('Col Total')).toBeTruthy();
  });

  it('aggregates cells and calculates grand total', () => {
    const { getByText } = renderWithI18n(PivotMatrix, {
      data: sampleData,
      measures: [{ id: 'revenue', label: '销售额', field: 'revenue', aggregation: 'sum' }]
    }, 'zh-CN');

    // Grand total: 1200 + 800 + 1500 + 900 = 4400
    expect(getByText('4,400')).toBeTruthy();
  });

  it('triggers onCellClick when a matrix cell is clicked', async () => {
    let clickedParams: unknown = null;
    const { container } = renderWithI18n(PivotMatrix, {
      data: sampleData,
      onCellClick: (params) => {
        clickedParams = params;
      }
    }, 'zh-CN');

    const cells = container.querySelectorAll('tbody td');
    if (cells.length > 1) {
      if (cells[1]) await fireEvent.click(cells[1]);
      expect(clickedParams).toBeTruthy();
    }
  });
});
