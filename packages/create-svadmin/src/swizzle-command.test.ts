import { describe, expect, it } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { compile } from 'svelte/compiler';
import { planSwizzle, SWIZZLE_CATALOG, swizzleCommand } from './swizzle-command';

describe('svadmin swizzle', () => {
  it('lists core, Pro components, and standard page templates in SWIZZLE_CATALOG', () => {
    expect(SWIZZLE_CATALOG.length).toBeGreaterThanOrEqual(25);
    const names = SWIZZLE_CATALOG.map((c) => c.name);
    for (const expected of [
      'AutoTable',
      'AutoForm',
      'ModalForm',
      'DrawerForm',
      'Sidebar',
      'BetaSchemaForm',
      'QueryFilter',
      'LightFilter',
      'ProDescriptions',
      'ProCard',
      'ProField',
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

  it('plans wrapper swizzling for core and @svadmin/ui/pro components', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-swizzle-test-'));
    try {
      const plan = planSwizzle({
        component: 'AutoTable',
        projectDirectory: tempDir,
        targetDir: 'src/components/svadmin',
      });

      expect(plan.component).toBe('AutoTable');
      expect(plan.targetFilePath).toBe(path.join(tempDir, 'src/components/svadmin/AutoTable.svelte'));
      expect(plan.exists).toBe(false);
      expect(plan.content).toContain("import { AutoTable as BaseAutoTable } from '@svadmin/ui'");
      expect(() => compile(plan.content, { generate: 'client' })).not.toThrow();

      const proPlan = planSwizzle({
        component: 'BetaSchemaForm',
        projectDirectory: tempDir,
      });
      expect(proPlan.content).toContain("import { BetaSchemaForm as BaseBetaSchemaForm } from '@svadmin/ui/pro'");
      expect(() => compile(proPlan.content, { generate: 'client' })).not.toThrow();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('performs multi-file eject for Pro components and page templates with rewritten imports', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-swizzle-multi-'));
    try {
      const schemaFormPlan = planSwizzle({
        component: 'BetaSchemaForm',
        projectDirectory: tempDir,
        eject: true,
      });
      expect(schemaFormPlan.files.length).toBeGreaterThanOrEqual(2);
      expect(schemaFormPlan.files.some((f) => f.relativePath.endsWith('BetaSchemaForm.svelte'))).toBe(true);
      expect(schemaFormPlan.files.some((f) => f.relativePath.endsWith('beta-schema-columns.ts') && f.kind === 'helper')).toBe(true);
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

      await swizzleCommand(['BetaSchemaForm', tempDir, '--eject', '--write']);
      expect(fs.existsSync(path.join(tempDir, 'src/components/svadmin/BetaSchemaForm.svelte'))).toBe(true);
      expect(fs.existsSync(path.join(tempDir, 'src/components/svadmin/beta-schema-columns.ts'))).toBe(true);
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
