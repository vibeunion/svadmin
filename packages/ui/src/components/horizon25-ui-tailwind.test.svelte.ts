import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Carousel from './Carousel.svelte';
import PageContainer from './PageContainer.svelte';
import ProCard from './ProCard.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

afterEach(() => {
  cleanup();
});

describe('Horizon-25 Lane 1: Pure-Tailwind Migration Across 25 @svadmin/ui & @svadmin/ui-enterprise Components', () => {
  it('enforces zero <style> blocks and zero hardcoded template color literals across all 25 migrated components (including 100% non-print @svadmin/ui-enterprise closure)', () => {
    const migratedComponents = [
      '../../../ui-enterprise/src/components/IpWhitelistDrawer.svelte',
      '../../../ui-enterprise/src/components/ApprovalCenter.svelte',
      '../../../ui-enterprise/src/components/IpAccessRuleEditor.svelte',
      './JsonSchemaForm.svelte',
      './ItemList.svelte',
      './SvarResourceTableView.svelte',
      './ComboboxField.svelte',
      './FileUpload.svelte',
      './PageContainer.svelte',
      './ResizeBox.svelte',
      './CodeEditor.svelte',
      './JsonEditor.svelte',
      './ThemeDesignLabPanel.svelte',
      './BlockGalleryJsonDrawer.svelte',
      './ProCard.svelte',
      './ui/DesignSystemShowcase.svelte',
      './ResizableGrid.svelte',
      './ScrollableTable.svelte',
      './TreeTable.svelte',
      './Carousel.svelte',
      './ComponentPlayground.svelte',
      './BlockGalleryShowcase.svelte',
      './NotificationCenter.svelte',
      './TokenAnatomyInspector.svelte',
      './BlockGalleryDiffPanel.svelte',
    ];

    for (const rel of migratedComponents) {
      const src = readFile(rel);
      expect(src, rel).not.toContain('<style');
      const templatePart = src.split('</script>').at(-1) ?? '';
      expect(templatePart, `${rel} template hex`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(templatePart, `${rel} template rgba`).not.toMatch(/\brgba?\(/iu);
    }
  });

  it('renders pure-Tailwind ProCard responsive breakpoint colSpan variables and collapsible disclosure', async () => {
    const oncollapse = vi.fn();
    const view = render(ProCard, {
      title: 'Cluster Capacity',
      collapsible: true,
      colSpan: { xs: 24, md: 12, xl: 8 },
      oncollapse,
    });

    const card = view.container.querySelector('[data-svadmin-component="ProCard"]');
    expect(card).not.toBeNull();
    expect(card?.className).toContain('svadmin-procard-responsive-span');
    expect(card?.className).toContain('[grid-column:var(--procard-col-xs,span_24/span_24)]');
    expect(card?.getAttribute('style')).toContain('--procard-col-md: span 12 / span 12');
    expect(card?.getAttribute('style')).toContain('--procard-col-xl: span 8 / span 8');

    const toggleHeader = view.getByRole('button', { name: /Cluster Capacity/iu });
    await fireEvent.click(toggleHeader);
    expect(oncollapse).toHaveBeenCalledWith(true);
  });

  it('renders pure-Tailwind PageContainer auto/ghost canvas classes and switches header tabs', async () => {
    const onTabChange = vi.fn();
    const view = render(PageContainer, {
      title: 'Service Governance',
      ghost: 'auto',
      tabs: [
        { key: 'overview', label: 'Overview' },
        { key: 'policies', label: 'Policies', badge: 4 },
      ],
      onTabChange,
    });

    const canvas = view.container.querySelector('[data-svadmin-page-canvas]');
    expect(canvas).not.toBeNull();
    expect(canvas?.getAttribute('data-ghost')).toBe('auto');
    expect(canvas?.className).toContain('data-[ghost=true]:border-0');

    const policiesTab = view.getByRole('tab', { name: /Policies/iu });
    await fireEvent.click(policiesTab);
    expect(onTabChange).toHaveBeenCalledWith('policies');
  });

  it('renders pure-Tailwind Carousel slide indicators and advances active slide', async () => {
    const onchange = vi.fn();
    const view = render(Carousel, {
      count: 3,
      arrows: true,
      onchange,
    });

    const slides = view.container.querySelectorAll('.svadmin-carousel__slide');
    expect(slides.length).toBe(3);
    const dots = view.container.querySelectorAll('[role="tab"]');
    expect(dots.length).toBe(3);
    if (dots[1]) {
      await fireEvent.click(dots[1]);
      expect(onchange).toHaveBeenCalledWith(1);
    }
  });
});
