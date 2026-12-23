import { describe, expect, it } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { compile } from 'svelte/compiler';
import {
  ejectUiComponentFiles,
  planSwizzle,
  SWIZZLE_CATALOG,
  swizzleCommand,
} from './swizzle-command';

const FORBIDDEN_INVALID_UI_IMPORTS = [
  "@svadmin/ui/utils",
  "@svadmin/ui/icons",
  "@svadmin/ui/rendering/index",
  "@svadmin/ui/notifications.svelte",
  "@svadmin/ui/confirm-dialog.svelte",
  "@svadmin/ui/ui-preferences.svelte",
  "@svadmin/ui/router-state.svelte",
  "@svadmin/ui/component-registry.svelte",
];

describe('svadmin swizzle', () => {
  it('lists expanded core, Pro components, and standard page templates in SWIZZLE_CATALOG', () => {
    expect(SWIZZLE_CATALOG.length).toBeGreaterThanOrEqual(45);
    const names = SWIZZLE_CATALOG.map((c) => c.name);
    for (const expected of [
      'AutoTable',
      'AutoForm',
      'ProForm',
      'Layout',
      'Header',
      'Sidebar',
      'Modal',
      'Drawer',
      'PageContainer',
      'ModalForm',
      'DrawerForm',
      'BetaSchemaForm',
      'QueryFilter',
      'LightFilter',
      'ProDescriptions',
      'ProCard',
      'ProList',
      'ProField',
      'EditableTable',
      'TreeTable',
      'LoginFormPage',
      'ThemeSettingsDrawer',
      'WorkplaceTemplate',
      'MonitorTemplate',
      'AnalysisTemplate',
      'SearchTableTemplate',
      'BasicFormTemplate',
      'StepFormTemplate',
      'AccountCenterTemplate',
    ]) {
      expect(names).toContain(expected);
    }
  });

  it('plans wrapper swizzling with bind: prop forwarding and compiles cleanly in Svelte 5', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-swizzle-test-'));
    try {
      const autoTablePlan = planSwizzle({
        component: 'AutoTable',
        projectDirectory: tempDir,
        targetDir: 'src/components/svadmin',
      });
      expect(autoTablePlan.component).toBe('AutoTable');
      expect(autoTablePlan.targetFilePath).toBe(path.join(tempDir, 'src/components/svadmin/AutoTable.svelte'));
      expect(autoTablePlan.exists).toBe(false);
      expect(autoTablePlan.content).toContain("import { AutoTable as BaseAutoTable } from '@svadmin/ui'");
      expect(autoTablePlan.content).toContain('viewMode = $bindable()');
      expect(autoTablePlan.content).toContain('activeToolbarTab = $bindable()');
      expect(autoTablePlan.content).toContain('bind:viewMode bind:activeToolbarTab');
      expect(() => compile(autoTablePlan.content, { generate: 'client' })).not.toThrow();

      const modalPlan = planSwizzle({ component: 'Modal', projectDirectory: tempDir });
      expect(modalPlan.content).toContain('open = $bindable()');
      expect(modalPlan.content).toContain('fullscreen = $bindable()');
      expect(modalPlan.content).toContain('bind:open bind:fullscreen');
      expect(() => compile(modalPlan.content, { generate: 'client' })).not.toThrow();

      const drawerPlan = planSwizzle({ component: 'Drawer', projectDirectory: tempDir });
      expect(drawerPlan.content).toContain('bind:open');
      expect(() => compile(drawerPlan.content, { generate: 'client' })).not.toThrow();

      const pageContainerPlan = planSwizzle({ component: 'PageContainer', projectDirectory: tempDir });
      expect(pageContainerPlan.content).toContain('bind:activeTab bind:tabActiveKey');
      expect(() => compile(pageContainerPlan.content, { generate: 'client' })).not.toThrow();

      const proFormPlan = planSwizzle({ component: 'ProForm', projectDirectory: tempDir });
      expect(proFormPlan.content).toContain("import { ProForm as BaseProForm } from '@svadmin/ui/pro'");
      expect(proFormPlan.content).toContain('values = $bindable()');
      expect(proFormPlan.content).toContain('bind:values');
      expect(() => compile(proFormPlan.content, { generate: 'client' })).not.toThrow();

      const proPlan = planSwizzle({ component: 'BetaSchemaForm', projectDirectory: tempDir });
      expect(proPlan.content).toContain("import { BetaSchemaForm as BaseBetaSchemaForm } from '@svadmin/ui/pro'");
      expect(proPlan.content).toContain('bind:value');
      expect(() => compile(proPlan.content, { generate: 'client' })).not.toThrow();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('performs multi-file eject and rewrites relative imports to valid @svadmin/ui exports', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-swizzle-multi-'));
    try {
      for (const comp of ['AutoTable', 'AutoForm', 'ProForm', 'Layout', 'Header', 'Sidebar', 'Modal', 'Drawer', 'PageContainer'] as const) {
        const plan = planSwizzle({
          component: comp,
          projectDirectory: tempDir,
          eject: true,
        });
        expect(plan.files.length).toBeGreaterThanOrEqual(1);
        for (const file of plan.files) {
          for (const badImport of FORBIDDEN_INVALID_UI_IMPORTS) {
            expect(file.content).not.toContain(badImport);
          }
          expect(file.content).not.toMatch(/from\s+['"]\.\.\//);
        }
      }

      const layoutPlan = planSwizzle({ component: 'Layout', projectDirectory: tempDir, eject: true });
      expect(layoutPlan.content).toContain("from '@svadmin/ui/primitives'");
      expect(layoutPlan.content).toContain("from '@svadmin/ui/component-registry'");
      expect(layoutPlan.content).toContain("from '@svadmin/ui'");

      const autoFormPlan = planSwizzle({ component: 'AutoForm', projectDirectory: tempDir, eject: true });
      expect(autoFormPlan.content).toContain("from '@svadmin/ui/rendering'");

      const schemaFormPlan = planSwizzle({
        component: 'BetaSchemaForm',
        projectDirectory: tempDir,
        eject: true,
      });
      expect(schemaFormPlan.files.length).toBeGreaterThanOrEqual(2);
      expect(schemaFormPlan.files.some((f) => f.relativePath.endsWith('BetaSchemaForm.svelte'))).toBe(true);
      expect(schemaFormPlan.files.some((f) => f.relativePath.endsWith('beta-schema-layout.ts') && f.kind === 'helper')).toBe(true);
      expect(schemaFormPlan.content).toContain("from '@svadmin/ui/components/JsonSchemaForm.svelte'");

      const templatePlan = planSwizzle({
        component: 'WorkplaceTemplate',
        projectDirectory: tempDir,
        eject: true,
      });
      expect(templatePlan.files.length).toBeGreaterThanOrEqual(2);
      expect(templatePlan.files.some((f) => f.relativePath.endsWith('WorkplaceTemplate.svelte'))).toBe(true);
      expect(templatePlan.files.some((f) => f.relativePath.endsWith('TemplatePageShell.svelte'))).toBe(true);
      const shellFile = templatePlan.files.find((f) => f.relativePath.endsWith('TemplatePageShell.svelte'));
      expect(shellFile?.content).not.toContain("from '../");

      const legacyEjectFiles = ejectUiComponentFiles('Header.svelte', tempDir);
      expect(legacyEjectFiles.length).toBeGreaterThanOrEqual(1);
      expect(legacyEjectFiles[0]?.content).not.toContain("from '../");
      expect(legacyEjectFiles[0]?.content).not.toContain('@svadmin/ui/utils');

      await swizzleCommand(['BetaSchemaForm', tempDir, '--eject', '--write']);
      expect(fs.existsSync(path.join(tempDir, 'src/components/svadmin/BetaSchemaForm.svelte'))).toBe(true);
      expect(fs.existsSync(path.join(tempDir, 'src/components/svadmin/_helpers/beta-schema-layout.ts'))).toBe(true);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('throws an error for an unknown component', () => {
    expect(() => planSwizzle({ component: 'NonExistent' })).toThrow(
      'Unknown component "NonExistent"',
    );
  });
});
