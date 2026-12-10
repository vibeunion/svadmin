import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import PdfDocumentViewer from './PdfDocumentViewer.svelte';
import I18nTestHost from './i18n.test-host.svelte';
import SpreadsheetView from './SpreadsheetView.svelte';
import DecisionTable from './DecisionTable.svelte';
import OfflineSyncBanner from '@svadmin/ui/components/OfflineSyncBanner.svelte';

describe('PdfDocumentViewer, SpreadsheetView, DecisionTable, and OfflineSyncBanner', () => {
  it('renders PdfDocumentViewer with toolbar and page info', () => {
    const view = render(PdfDocumentViewer, {
      fileName: 'Agreement.pdf',
      totalPages: 5,
      currentPage: 1,
    });

    expect(view.container.textContent).toContain('Agreement.pdf');
    expect(view.container.textContent).toContain('1');
    expect(view.container.textContent).toContain('5');
    expect(view.container.textContent).toContain('Download');
  });

  it('falls back to a native iframe when EmbedPDF is disabled', () => {
    const view = render(PdfDocumentViewer, {
      fileUrl: '/contracts/agreement.pdf',
      fileName: 'Agreement.pdf',
      embedpdf: false,
    });

    const iframe = view.container.querySelector('iframe');
    expect(iframe?.getAttribute('src')).toBe('/contracts/agreement.pdf');
    expect(iframe?.getAttribute('title')).toBe('Agreement.pdf');
  });

  it('localizes PdfDocumentViewer toolbar in zh-CN and respects allowPrint / allowDownload flags', () => {
    const zhView = render(
      PdfDocumentViewer,
      {
        fileName: '受控报告.pdf',
        totalPages: 3,
        currentPage: 1,
        embedpdf: false,
      },
      { wrapper: I18nTestHost, wrapperProps: { locale: 'zh-CN' } },
    );
    expect(zhView.container.textContent).toContain('打印');
    expect(zhView.container.textContent).toContain('下载');
    expect(zhView.container.querySelector('[aria-label="上一页"]')).not.toBeNull();

    const restrictedView = render(
      PdfDocumentViewer,
      {
        fileName: '受控只读.pdf',
        embedpdf: false,
        allowPrint: false,
        allowDownload: false,
      },
      { wrapper: I18nTestHost, wrapperProps: { locale: 'zh-CN' } },
    );
    expect(restrictedView.container.textContent).not.toContain('打印');
    expect(restrictedView.container.textContent).not.toContain('下载');
  });

  it('renders SpreadsheetView with grid and formula evaluation', () => {
    const view = render(SpreadsheetView, {
      sheets: [
        {
          id: 's1',
          name: 'Q3 Report',
          rows: 3,
          cols: 3,
          cells: { A1: '10', A2: '20', A3: '=SUM(A1:A2)' },
        },
      ],
    });

    expect(view.container.textContent).toContain('Q3 Report');
    expect(view.container.textContent).toContain('Export CSV');
    expect(view.container.querySelector('table')).not.toBeNull();
  });

  it('reports circular formula references without executing dynamic code', () => {
    const view = render(SpreadsheetView, {
      sheets: [
        {
          id: 's1',
          name: 'Cycle',
          rows: 2,
          cols: 2,
          cells: { A1: '=B1+1', B1: '=A1+1' },
        },
      ],
    });

    const values = Array.from(view.container.querySelectorAll('input')).map((input) => input.value);
    expect(values).toContain('#CYCLE!');
  });

  it('renders DecisionTable with condition and action columns', () => {
    const view = render(DecisionTable, {
      title: 'Discount Policy',
      columns: [
        { key: 'level', label: 'Level', type: 'condition' },
        { key: 'rate', label: 'Rate', type: 'action' },
      ],
      rules: [{ id: 'r1', values: { level: 'Gold', rate: '20%' } }],
    });

    expect(view.container.textContent).toContain('Discount Policy');
    expect(view.container.textContent).toContain('Conditions');
    expect(view.container.textContent).toContain('Actions');
  });

  it('renders OfflineSyncBanner with pending mutation count', () => {
    const view = render(OfflineSyncBanner, {
      isOnline: false,
      pendingMutations: [
        { id: 'm1', action: 'update', resource: 'orders', timestamp: '12:00' },
      ],
    });

    expect(view.container.textContent).toContain('Offline Mode');
    expect(view.container.textContent).toContain('Sync Now');
  });
});
