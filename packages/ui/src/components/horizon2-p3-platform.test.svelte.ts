import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  exportFigmaVariablesDualMode,
  importFigmaVariablesDualMode,
} from '../figma-variables-bridge.js';
import { invoker } from '../invoker-commands.js';
import BlockGalleryShowcase from './BlockGalleryShowcase.svelte';
import Modal from './Modal.svelte';
import Sheet from './ui/sheet/sheet.svelte';
import { Select } from './ui/select/index.js';

const mounted: Array<{ instance: Record<string, unknown>; host: HTMLElement }> = [];

function mountComp<T extends Record<string, unknown>>(
  Comp: Parameters<typeof mount>[0],
  props: Record<string, unknown>,
): { instance: T; host: HTMLElement } {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const instance = mount(Comp, { target: host, props }) as T;
  mounted.push({ instance, host });
  flushSync();
  return { instance, host };
}

afterEach(() => {
  while (mounted.length > 0) {
    const item = mounted.pop();
    if (item) {
      unmount(item.instance);
      item.host.remove();
    }
  }
});

describe('Horizon-2 P3: Figma/DTCG Dual-Mode Bridge, BlockGallery Dev Bridge, & Native Open UI', () => {
  it('round-trips Light/Dark Dual-Mode Figma Variables <-> 184-token W3C DTCG with alias resolution', () => {
    const figmaDoc = exportFigmaVariablesDualMode(
      {
        customBrandColor: '#0f766e',
        borderRadiusPx: 10,
        fontSizePx: 15,
        componentRegistryOverrides: {
          Button: { radius: '10px' },
        },
      },
      {
        collectionName: 'Enterprise Teal',
        darkComponentOverrides: {
          Card: { bg: '#0b1120' },
        },
      },
    );

    expect(figmaDoc.schemaVersion).toBe('svadmin/figma-variables-v1');
    const col = figmaDoc.collections[0];
    expect(col?.modes.map((m) => m.name)).toEqual(['Light', 'Dark']);
    expect(col?.variables.length).toBeGreaterThanOrEqual(190);

    const imported = importFigmaVariablesDualMode(JSON.stringify(figmaDoc));
    expect(imported.light.themeInput.customBrandColor?.toLowerCase()).toBe('#0f766e');
    expect(imported.light.themeInput.borderRadiusPx).toBe(10);
    expect(imported.light.cssVariables['--svadmin-button-radius']).toBe('10px');
    expect(imported.darkCssVariables['--svadmin-card-bg']?.toLowerCase()).toBe('#0b1120');
    expect(imported.cssStylesheet).toContain(':root {');
    expect(imported.cssStylesheet).toContain('.dark, [data-theme="dark"] {');
  });

  it('BlockGalleryShowcase connects to devBridgeEndpoint, loads workspace files, and runs one-click install', async () => {
    const onBlockInstalled = vi.fn();
    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/__svadmin/blocks/status')) {
        return new Response(
          JSON.stringify({
            ok: true,
            bridgeToken: 'tok-test-99',
            localFiles: {},
            materialState: { version: 1, blocks: {} },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.includes('/__svadmin/blocks/install')) {
        expect((init?.headers as Record<string, string>)?.['x-svadmin-bridge-token']).toBe('tok-test-99');
        const body = JSON.parse(String(init?.body ?? '{}')) as { blockName: string };
        return new Response(
          JSON.stringify({
            ok: true,
            blockName: body.blockName,
            installedOrder: [body.blockName],
            writtenFiles: [`src/features/${body.blockName}/index.ts`],
            localFiles: { [`src/features/${body.blockName}/index.ts`]: '// installed' },
            materialState: { version: 1, blocks: {} },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 404 });
    }) as unknown as typeof fetch;

    const { host } = mountComp(BlockGalleryShowcase, {
      devBridgeEndpoint: '/__svadmin/blocks',
      fetchImpl: mockFetch,
      onBlockInstalled,
    });

    await vi.waitFor(() => {
      expect(host.querySelector('[data-testid="block-gallery-bridge-pill"]')).not.toBeNull();
    });

    const installBtn = host.querySelector<HTMLButtonElement>('[data-install-block]');
    expect(installBtn).not.toBeNull();
    const targetBlock = installBtn?.getAttribute('data-install-block') ?? '';
    installBtn?.click();

    await vi.waitFor(() => {
      expect(onBlockInstalled).toHaveBeenCalledWith(
        expect.objectContaining({
          blockName: targetBlock,
          writtenFiles: [`src/features/${targetBlock}/index.ts`],
        }),
      );
    });
    expect(host.querySelector('[data-testid="block-gallery-installed-notice"]')).not.toBeNull();
  });

  it('Standard Select renders NativeCustomizableSelect fast-path when preferNativeBaseSelect is enabled', () => {
    const onChange = vi.fn();
    const { host } = mountComp(Select, {
      preferNativeBaseSelect: true,
      value: 'prod',
      onChange,
      options: [
        { value: 'staging', label: 'Staging' },
        { value: 'prod', label: 'Production' },
      ],
    });

    const baseSelect = host.querySelector<HTMLSelectElement>('[data-slot="native-customizable-select"]');
    expect(baseSelect).not.toBeNull();
    expect(baseSelect?.querySelector('selectedcontent')).not.toBeNull();

    if (baseSelect) {
      baseSelect.value = 'staging';
      baseSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
    flushSync();
    expect(onChange).toHaveBeenCalledWith('staging');
  });

  it('use:invoker declaratively opens and closes Modal and Drawer (Sheet) via commandfor / command', () => {
    mountComp(Modal, {
      id: 'invoker-test-modal',
      title: 'Declarative Modal',
    });
    mountComp(Sheet, {
      id: 'invoker-test-drawer',
    });

    const openModalBtn = document.createElement('button');
    const closeModalBtn = document.createElement('button');
    const openDrawerBtn = document.createElement('button');
    const closeDrawerBtn = document.createElement('button');
    document.body.append(openModalBtn, closeModalBtn, openDrawerBtn, closeDrawerBtn);

    const a1 = invoker(openModalBtn, { target: 'invoker-test-modal', command: 'show-modal' });
    const a2 = invoker(closeModalBtn, { target: 'invoker-test-modal', command: 'close' });
    const a3 = invoker(openDrawerBtn, { target: 'invoker-test-drawer', command: 'show-modal' });
    const a4 = invoker(closeDrawerBtn, { target: 'invoker-test-drawer', command: 'close' });

    expect(openModalBtn.getAttribute('commandfor')).toBe('invoker-test-modal');
    expect(openModalBtn.getAttribute('command')).toBe('show-modal');

    openModalBtn.click();
    flushSync();
    expect(document.querySelector('[data-svadmin-component="Modal"]')).not.toBeNull();

    closeModalBtn.click();
    flushSync();

    openDrawerBtn.click();
    flushSync();
    expect(document.querySelector('[data-slot="sheet"][data-state="open"]')).not.toBeNull();

    closeDrawerBtn.click();
    flushSync();
    expect(document.querySelector('[data-slot="sheet"][data-state="open"]')).toBeNull();

    a1.destroy();
    a2.destroy();
    a3.destroy();
    a4.destroy();
    openModalBtn.remove();
    closeModalBtn.remove();
    openDrawerBtn.remove();
    closeDrawerBtn.remove();
  });

  it('overlay surfaces declare Tailwind v4 starting: and allow-discrete top-layer transitions', () => {
    const recipesSrc = fs.readFileSync(path.resolve(import.meta.dirname, '../recipes.ts'), 'utf8');
    const menusSrc = fs.readFileSync(
      path.resolve(import.meta.dirname, '../components/ui/dropdown-menu/dropdown-menu-content.svelte'),
      'utf8',
    );
    expect(recipesSrc).toContain('starting:[&[open]]:opacity-0');
    expect(recipesSrc).toContain('animate-sv-dialog-enter');
    expect(menusSrc).toContain('starting:[&:popover-open]:opacity-0');
    for (const rel of [
      '../components/FormItem.svelte',
      '../components/NativeCustomizableSelect.svelte',
      '../components/Trigger.svelte',
    ]) {
      const src = fs.readFileSync(path.resolve(import.meta.dirname, rel), 'utf8');
      expect(src).toContain('allow-discrete');
    }
  });
});
