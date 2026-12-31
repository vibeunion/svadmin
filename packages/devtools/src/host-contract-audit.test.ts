import { describe, expect, test } from 'bun:test';
import { auditHostUiSources } from './host-contract-audit';

describe('auditHostUiSources (SVAdmin Host UI Contract Doctor)', () => {
  test('passes a clean SVAdmin host with ConfigProvider, ConfirmDialogHost, and zero escapes', () => {
    const report = auditHostUiSources(
      [
        {
          path: 'src/App.svelte',
          content:
            '<script>import { ConfigProvider, ConfirmDialogHost } from "@svadmin/ui";</script><ConfigProvider><ConfirmDialogHost /></ConfigProvider>',
        },
        {
          path: 'src/pages/OrdersPage.svelte',
          content: '<script>import { Select } from "@svadmin/ui";</script><Select />',
        },
        {
          path: 'src/app.css',
          content: '@import "tailwindcss";\n@import "@svadmin/ui/tailwind.css";',
        },
      ],
      { rootEntryPath: 'src/App.svelte' },
    );

    expect(report.passed).toBe(true);
    expect(report.violations).toHaveLength(0);
    expect(report.metrics.nativeWindowDialogs).toBe(0);
    expect(report.metrics.nativeSelects).toBe(0);
  });

  test('flags missing root hosts, window.confirm, native <select>, [data-slot] overrides, and !important', () => {
    const report = auditHostUiSources(
      [
        { path: 'src/App.svelte', content: '<main>bare app</main>' },
        {
          path: 'src/pages/Legacy.svelte',
          content:
            '<script>if (window.confirm("delete?")) {}</script><select><option>A</option></select><style>.x{color:red}</style>',
        },
        {
          path: 'src/app.css',
          content: "[data-slot='dialog-content'] { border-radius: 6px !important; }",
        },
      ],
      { rootEntryPath: 'src/App.svelte' },
    );

    expect(report.passed).toBe(false);
    const rules = report.violations.map((v) => v.rule);
    expect(rules).toContain('missing-config-provider');
    expect(rules).toContain('missing-confirm-dialog-host');
    expect(rules).toContain('native-window-dialog');
    expect(rules).toContain('native-select-escape');
    expect(rules).toContain('scoped-style-block');
    expect(rules).toContain('data-slot-override');
    expect(rules).toContain('important-override');
  });

  test('supports ratcheted legacy budgets while still enforcing zero native window dialogs', () => {
    const report = auditHostUiSources(
      [
        {
          path: 'src/App.svelte',
          content: '<ConfigProvider><ConfirmDialogHost /></ConfigProvider>',
        },
        {
          path: 'src/pages/Legacy.svelte',
          content: '<div class="p-4">ok</div><style>.legacy { display: grid; }</style>',
        },
      ],
      {
        rootEntryPath: 'src/App.svelte',
        budgets: { maxScopedStyleFiles: 1 },
      },
    );

    expect(report.passed).toBe(true);
    expect(report.metrics.scopedStyleFiles).toBe(1);
  });
});
