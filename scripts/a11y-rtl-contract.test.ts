import { describe, expect, it } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { auditMarkupAriaContracts } from '../packages/ui/src/a11y-rtl-contract-audit.js';

const repoRoot = path.resolve(import.meta.dir, '..');

describe('Horizon-8 ARIA, Forced-Colors & RTL Logical Geometry Contracts (h8-9 & h8-10)', () => {
  it('enforces W3C CSS Color 4 forced-colors system tokens via Tailwind v4 utilities and anatomy links', () => {
    const anatomyIndex = fs.readFileSync(
      path.join(repoRoot, 'packages/ui/src/styles/anatomy.css'),
      'utf8',
    );
    expect(anatomyIndex).toContain('@import "./anatomy/shell-and-panels.css";');

    const shellCss = fs.readFileSync(
      path.join(repoRoot, 'packages/ui/src/styles/anatomy/shell-and-panels.css'),
      'utf8',
    );
    expect(shellCss).not.toContain('@media (forced-colors: active)');

    const utilitySources = [
      'packages/ui/src/recipes.ts',
      'packages/ui/src/components/ui/dropdown-menu/dropdown-menu-content.svelte',
      'packages/ui/src/components/ui/skeleton/skeleton.svelte',
    ]
      .map((rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8'))
      .join('\n');
    for (const token of ['Canvas', 'CanvasText', 'Highlight', 'GrayText', 'ButtonText']) {
      expect(utilitySources).toMatch(new RegExp(`forced-colors:[^\\s"']*\\b${token}\\b`, 'u'));
    }
  });

  it('verifies SplitterPanel W3C APG role="separator" range ARIA attributes, keyboard Home/End/Shift+Arrow, and RTL inversion', () => {
    const splitterPanel = fs.readFileSync(
      path.join(repoRoot, 'packages/ui/src/components/SplitterPanel.svelte'),
      'utf8',
    );
    const audit = auditMarkupAriaContracts(splitterPanel);
    expect(audit.passed).toBe(true);
    expect(splitterPanel).toContain("e.key === 'Home'");
    expect(splitterPanel).toContain("e.key === 'End'");
    expect(splitterPanel).toContain('e.shiftKey ? 15 : 5');

    const splitterRoot = fs.readFileSync(
      path.join(repoRoot, 'packages/ui/src/components/Splitter.svelte'),
      'utf8',
    );
    expect(splitterRoot).toContain('inset-inline-start');
    expect(splitterRoot).toContain('isRtlDirection');
  });

  it('verifies EnterpriseB2bWidget & SurfaceWidgetBoundary use semantic <button> triggers and forced-colors borders', () => {
    const b2bWidget = fs.readFileSync(
      path.join(repoRoot, 'packages/surface/src/components/EnterpriseB2bWidget.svelte'),
      'utf8',
    );
    const boundaryWidget = fs.readFileSync(
      path.join(repoRoot, 'packages/surface/src/components/SurfaceWidgetBoundary.svelte'),
      'utf8',
    );
    expect(auditMarkupAriaContracts(b2bWidget).passed).toBe(true);
    expect(auditMarkupAriaContracts(boundaryWidget).passed).toBe(true);
    expect(b2bWidget).toContain('forced-colors:border-[CanvasText]');
    expect(boundaryWidget).toContain('<svelte:boundary');
  });

  it('verifies NumericInput, DateTimeInput, and FormItem preserve aria-describedby and aria-invalid linkage', () => {
    for (const rel of [
      'packages/ui/src/components/NumericInput.svelte',
      'packages/ui/src/components/DateTimeInput.svelte',
      'packages/ui/src/components/FormItem.svelte',
    ]) {
      const content = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      expect(content).toContain('aria-describedby');
    }

    // Negative test: auditMarkupAriaContracts catches raw <div onclick> without role/tabindex and invalid inputs without aria-describedby
    const badReport = auditMarkupAriaContracts(
      '<div onclick={openPicker}>Pick Date</div><input aria-invalid="true" value="bad" />',
      { requireDescribedByOnInvalidInputs: true },
    );
    expect(badReport.passed).toBe(false);
    expect(badReport.violations.map((v) => v.ruleId)).toEqual([
      'interactive-non-semantic-trigger',
      'invalid-input-missing-describedby',
    ]);
  });
});
