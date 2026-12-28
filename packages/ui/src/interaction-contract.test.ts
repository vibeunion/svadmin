import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const uiRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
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
    const popconfirm = readFileSync(resolve(uiRoot, 'src/components/Popconfirm.svelte'), 'utf8');
    expect(popconfirm).toContain('svadmin-popconfirm grid w-max max-w-80 gap-[var(--svadmin-space-4)] p-[var(--svadmin-space-4)]');
    const recipesSrc = readFileSync(resolve(uiRoot, 'src/recipes.ts'), 'utf8');
    expect(recipesSrc).toContain('data-[dialog-size=sm]:max-w-[min(400px,calc(100%-2rem))]');
    expect(recipesSrc).toContain('data-[dialog-size=md]:max-w-[min(520px,calc(100%-2rem))]');
    expect(recipesSrc).toContain('data-[dialog-size=lg]:max-w-[min(720px,calc(100%-2rem))]');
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
