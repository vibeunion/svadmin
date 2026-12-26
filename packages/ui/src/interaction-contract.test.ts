import { readFileSync } from 'node:fs';
import { readResolvedCssFile } from '../test/read-resolved-css.js';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const uiRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const appCss = [
  'src/styles/tokens.css',
  'src/styles/base.css',
  'src/styles/component-tokens.css',
  'src/styles/anatomy.css',
  'src/styles/aliases.css',
]
  .map((file) => readResolvedCssFile(resolve(uiRoot, file)))
  .join('\n');
const modalForm = readFileSync(resolve(uiRoot, 'src/components/ModalForm.svelte'), 'utf8');
const fieldRenderer = readFileSync(resolve(uiRoot, 'src/components/FieldRenderer.svelte'), 'utf8');
const toastHost = readFileSync(resolve(uiRoot, 'src/components/Toast.svelte'), 'utf8');
const autoTable = [
  readFileSync(resolve(uiRoot, 'src/components/AutoTable.svelte'), 'utf8'),
  readFileSync(resolve(uiRoot, 'src/components/AutoTableLoadingView.svelte'), 'utf8'),
  readFileSync(resolve(uiRoot, 'src/components/AutoTableDefaultEmpty.svelte'), 'utf8'),
].join('\n');

describe('interaction contract', () => {
  it('keeps popconfirm within 320px and dialog sizes at 400/520/720', () => {
    expect(appCss).toContain(
      '.svadmin-popconfirm { display: grid; gap: var(--svadmin-space-4); width: max-content; max-width: 20rem; padding: var(--svadmin-space-4); }',
    );
    expect(appCss).toContain(
      '.svadmin-dialog-content[data-dialog-size="sm"] { max-width: min(400px, calc(100% - 2rem)); }',
    );
    expect(appCss).toContain(
      '.svadmin-dialog-content[data-dialog-size="md"] { max-width: min(520px, calc(100% - 2rem)); }',
    );
    expect(appCss).toContain(
      '.svadmin-dialog-content[data-dialog-size="lg"] { max-width: min(720px, calc(100% - 2rem)); }',
    );
    expect(fieldRenderer).toContain(
      'data-svadmin-field-description class="mt-1 text-xs leading-[1.667] text-muted-foreground"',
    );
  });

  it('keeps form dialogs from closing on the mask and gives message a normal type', () => {
    expect(modalForm).toContain('closeOnOverlayClick={maskClosable}');
    expect(modalForm).toContain('modalDefaults.maskClosable ?? false');
    expect(modalForm).toContain("modalDefaults.size ?? 'md'");
    expect(toastHost).toContain("case 'normal'");
    expect(toastHost).toContain("placement === 'top' ? 'top-center'");
  });

  it('gives AutoTable an accessible loading state and an empty state', () => {
    expect(autoTable).toContain('data-svadmin-table-state="loading"');
    expect(autoTable).toContain('aria-busy="true"');
    expect(autoTable).toContain("state={hasCriteria ? 'filtered-empty' : 'empty'}");
  });
});
