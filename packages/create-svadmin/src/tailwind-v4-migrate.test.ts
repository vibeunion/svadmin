import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  LEGACY_UTILITY_ALIAS_TO_TAILWIND,
  rewriteLegacyUtilityAliases,
} from './legacy-utility-alias-map';
import { checkCssEntryConfiguration } from './doctor-diagnostics';
import { applyMigrations, planMigrations } from './migrate-command';
import { doctorProjectFiles, runDoctorDiagnostics } from './project-maintenance';

describe('Tailwind v4 clean-cut migrate & doctor diagnostics', () => {
  test('legacy-utility-alias-map holds 974 bijective svadmin-u-* utility aliases', () => {
    const entries = Object.entries(LEGACY_UTILITY_ALIAS_TO_TAILWIND);
    expect(entries).toHaveLength(974);
    expect(new Set(entries.map(([, utility]) => utility)).size).toBe(974);
    for (const [alias, utility] of entries) {
      expect(alias).toMatch(/^svadmin-u-[a-f0-9]{12}$/);
      expect(utility.length).toBeGreaterThan(0);
    }

    const sample = `<div class="svadmin-u-60fbb7713999 svadmin-u-3960ffc248d9 svadmin-u-77a2a20e90d4 custom-cls svadmin-u-ffffffffffff">`;
    const result = rewriteLegacyUtilityAliases(sample);
    expect(result.replacedCount).toBe(3);
    expect(result.unknownAliases).toEqual(['svadmin-u-ffffffffffff']);
    expect(result.nextContent).toBe(
      `<div class="flex items-center gap-2 custom-cls svadmin-u-ffffffffffff">`,
    );
  });

  test('rewrites Vite config (object & callback forms, plugin ordering) and remains idempotent', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-tw4-vite-'));
    try {
      fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
      fs.writeFileSync(
        path.join(tmp, 'package.json'),
        JSON.stringify(
          {
            name: 'host-app',
            dependencies: { '@svadmin/ui': '^0.149.1' },
            devDependencies: { vite: '^7.0.0', tailwindcss: '^3.4.17' },
          },
          null,
          2,
        ),
      );
      fs.writeFileSync(
        path.join(tmp, 'vite.config.ts'),
        `import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig(({ mode }) => ({
  plugins: [
    svelte(),
  ],
  server: { port: 5173 },
}));
`,
      );
      fs.writeFileSync(
        path.join(tmp, 'src/app.css'),
        `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n@import "@svadmin/ui/app.css";\n\n:root {\n  --primary: #165DFF;\n}\n`,
      );

      const plan = planMigrations(tmp);
      const viteMatch = plan.matches.find((m) => m.relativePath === 'vite.config.ts');
      const pkgMatch = plan.matches.find((m) => m.relativePath === 'package.json');
      const cssMatch = plan.matches.find((m) => m.relativePath === 'src/app.css');

      expect(viteMatch?.ruleIds).toContain('tailwind-v4-vite-plugin');
      expect(viteMatch?.nextContent).toContain("import tailwindcss from '@tailwindcss/vite';");
      const twIdx = viteMatch?.nextContent.indexOf('tailwindcss()') ?? -1;
      const svIdx = viteMatch?.nextContent.indexOf('svelte()') ?? -1;
      expect(twIdx).toBeGreaterThan(0);
      expect(twIdx).toBeLessThan(svIdx);

      expect(pkgMatch?.ruleIds).toContain('tailwind-v4-dependencies');
      const nextPkg = JSON.parse(pkgMatch?.nextContent ?? '{}') as {
        devDependencies: Record<string, string>;
      };
      expect(nextPkg.devDependencies['tailwindcss']).toBe('4.3.5');
      expect(nextPkg.devDependencies['@tailwindcss/vite']).toBe('4.3.5');

      expect(cssMatch?.ruleIds).toContain('tailwind-v4-css-entry');
      expect(cssMatch?.ruleIds).toContain('tailwind-v4-directives');
      expect(cssMatch?.nextContent).toBe(
        `@import "tailwindcss";\n@import "@svadmin/ui/tailwind.css";\n\n:root {\n  --primary: #165DFF;\n}\n`,
      );

      applyMigrations(plan);

      // Second pass must be 100% idempotent with zero pending matches.
      const secondPlan = planMigrations(tmp);
      expect(secondPlan.matches).toHaveLength(0);
      expect(checkCssEntryConfiguration(tmp)).toEqual([]);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('synthesizes src/app.css for script-only CSS hosts, deduplicates leaf imports, and cleans obsolete postcss.config.js', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-tw4-sveltekit-'));
    try {
      fs.mkdirSync(path.join(tmp, 'src/routes'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'src/components'), { recursive: true });
      fs.writeFileSync(
        path.join(tmp, 'package.json'),
        JSON.stringify(
          {
            name: 'kit-host',
            dependencies: { '@svadmin/ui': '^0.149.1', '@svadmin/sveltekit': '^0.14.0' },
            devDependencies: {},
          },
          null,
          2,
        ),
      );
      fs.writeFileSync(
        path.join(tmp, 'vite.config.ts'),
        `import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit(), tailwindcss({ optimize: false })],
});
`,
      );
      fs.writeFileSync(
        path.join(tmp, 'postcss.config.js'),
        `export default {\n  plugins: {\n    tailwindcss: {},\n    autoprefixer: {},\n  },\n};\n`,
      );
      fs.writeFileSync(
        path.join(tmp, 'src/routes/+layout.svelte'),
        `<script lang="ts">
  import '@svadmin/ui/app.theme.css';
  import '@svadmin/ui/page-chrome.css';
  let { children } = $props();
</script>
<main class="svadmin-u-b3542e058833">{@render children()}</main>
`,
      );
      fs.writeFileSync(
        path.join(tmp, 'src/components/Widget.svelte'),
        `<script lang="ts">
  import '@svadmin/ui/data-panel.css';
</script>
<section class="svadmin-u-3e7ce58d64fa">Widget</section>
`,
      );

      // Before migration: doctor hard-gates must flag retired entries, plugin order, hash aliases, and legacy PostCSS.
      const preIssues = checkCssEntryConfiguration(tmp);
      expect(preIssues.length).toBeGreaterThanOrEqual(4);
      expect(preIssues.every((i) => i.severity === 'error')).toBe(true);
      expect(preIssues.some((i) => i.message.includes('app.theme.css'))).toBe(true);
      expect(preIssues.some((i) => i.message.includes('before svelte()/sveltekit()'))).toBe(true);
      expect(preIssues.some((i) => i.message.includes('svadmin-u-*'))).toBe(true);
      expect(preIssues.some((i) => i.message.includes('postcss.config.js'))).toBe(true);

      // Dry-run does not mutate disk.
      const plan = planMigrations(tmp);
      expect(fs.existsSync(path.join(tmp, 'src/app.css'))).toBe(false);
      expect(fs.existsSync(path.join(tmp, 'postcss.config.js'))).toBe(true);

      const createCssMatch = plan.matches.find((m) => m.relativePath === 'src/app.css');
      expect(createCssMatch?.action).toBe('create');
      const deletePostcssMatch = plan.matches.find((m) => m.relativePath === 'postcss.config.js');
      expect(deletePostcssMatch?.action).toBe('delete');

      applyMigrations(plan);

      expect(fs.existsSync(path.join(tmp, 'postcss.config.js'))).toBe(false);
      expect(fs.readFileSync(path.join(tmp, 'src/app.css'), 'utf8')).toBe(
        '@import "tailwindcss";\n@import "@svadmin/ui/tailwind.css";\n',
      );

      const layoutAfter = fs.readFileSync(path.join(tmp, 'src/routes/+layout.svelte'), 'utf8');
      expect(layoutAfter).toContain("import '../app.css';");
      expect(layoutAfter).not.toContain('@svadmin/ui/');
      expect(layoutAfter).toContain('class="space-y-6"');

      const widgetAfter = fs.readFileSync(path.join(tmp, 'src/components/Widget.svelte'), 'utf8');
      expect(widgetAfter).not.toContain('app.css');
      expect(widgetAfter).not.toContain('data-panel.css');
      expect(widgetAfter).toContain('class="space-y-4"');

      // Closed-loop verification: migrated project passes all CSS doctor gates with 0 issues.
      const postPkg = JSON.parse(fs.readFileSync(path.join(tmp, 'package.json'), 'utf8')) as {
        dependencies: Record<string, string>;
        devDependencies: Record<string, string>;
      };
      const postIssues = runDoctorDiagnostics(tmp, postPkg).filter((i) => i.category === 'css');
      expect(postIssues).toEqual([]);
      expect(planMigrations(tmp).matches).toHaveLength(0);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('doctor hard-gate rejects reversed @import order and preserves custom PostCSS plugins via advisory', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-tw4-order-'));
    try {
      fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'tsconfig.json'), '{}');
      fs.writeFileSync(path.join(tmp, 'src/svadmin.config.ts'), 'export default {};');
      fs.writeFileSync(
        path.join(tmp, 'src/app.css'),
        `@import "@svadmin/ui/tailwind.css";\n@import "tailwindcss";\n`,
      );
      fs.writeFileSync(
        path.join(tmp, 'postcss.config.mjs'),
        `export default { plugins: { tailwindcss: {}, 'postcss-nested': {} } };\n`,
      );

      const issues = checkCssEntryConfiguration(tmp);
      expect(
        issues.some(
          (i) =>
            i.severity === 'error' &&
            i.message.includes('@import "tailwindcss" must appear before'),
        ),
      ).toBe(true);
      expect(doctorProjectFiles(tmp).some((w) => w.includes('must appear before'))).toBe(true);

      const plan = planMigrations(tmp);
      expect(
        plan.advisories.some((a) => a.ruleId === 'legacy-postcss-tailwind-plugin'),
      ).toBe(true);
      expect(
        plan.matches.find((m) => m.relativePath === 'postcss.config.mjs'),
      ).toBeUndefined();

      applyMigrations(plan);
      expect(fs.readFileSync(path.join(tmp, 'src/app.css'), 'utf8')).toBe(
        `@import "tailwindcss";\n@import "@svadmin/ui/tailwind.css";\n`,
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('CLI subprocess enforces --check / doctor exit codes and reaches exit 0 after migrate --write', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-tw4-cli-e2e-'));
    const cliEntry = path.resolve(import.meta.dir, 'index.ts');
    const scaffoldPath = path.resolve(import.meta.dir, '..', 'scaffold-manifest.json');
    const scaffold = JSON.parse(fs.readFileSync(scaffoldPath, 'utf8')) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };

    try {
      fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
      fs.writeFileSync(
        path.join(tmp, 'package.json'),
        JSON.stringify(
          {
            name: 'cli-e2e-host',
            private: true,
            type: 'module',
            dependencies: { ...scaffold.dependencies },
            devDependencies: Object.fromEntries(Object.entries(scaffold.devDependencies).filter(([k]) => k !== 'tailwindcss' && k !== '@tailwindcss/vite')),
          },
          null,
          2,
        ),
      );
      fs.writeFileSync(path.join(tmp, 'tsconfig.json'), '{}');
      fs.writeFileSync(path.join(tmp, 'index.html'), '<!doctype html><html></html>');
      fs.writeFileSync(path.join(tmp, 'svadmin.config.ts'), 'export default {};');
      fs.writeFileSync(
        path.join(tmp, 'vite.config.ts'),
        `import { defineConfig } from 'vite';\nimport { svelte } from '@sveltejs/vite-plugin-svelte';\nexport default defineConfig({ plugins: [svelte()] });\n`,
      );
      fs.writeFileSync(
        path.join(tmp, 'src/app.css'),
        `@import "@svadmin/ui/app.css";\n`,
      );

      // 1. `doctor` must fail with exit code 1 before migration due to CSS hard-gates.
      const doctorBefore = Bun.spawnSync([process.execPath, cliEntry, 'doctor', tmp], {
        stdout: 'pipe',
        stderr: 'pipe',
      });
      expect(doctorBefore.exitCode).toBe(1);
      expect(doctorBefore.stdout.toString()).toContain('Retired @svadmin/ui CSS entry detected');

      // 2. `migrate --check` must exit 1 without mutating files.
      const migrateCheck = Bun.spawnSync([process.execPath, cliEntry, 'migrate', tmp, '--check'], {
        stdout: 'pipe',
        stderr: 'pipe',
      });
      expect(migrateCheck.exitCode).toBe(1);
      expect(fs.readFileSync(path.join(tmp, 'src/app.css'), 'utf8')).toContain('@svadmin/ui/app.css');

      // 3. `migrate --json --write` applies all codemods cleanly.
      const migrateWrite = Bun.spawnSync(
        [process.execPath, cliEntry, 'migrate', tmp, '--json', '--write'],
        { stdout: 'pipe', stderr: 'pipe' },
      );
      expect(migrateWrite.exitCode).toBe(0);
      const report = JSON.parse(migrateWrite.stdout.toString()) as {
        matches: Array<{ relativePath: string; ruleIds: string[]; action: string }>;
      };
      expect(report.matches.map((m) => m.relativePath)).toEqual(
        expect.arrayContaining(['src/app.css', 'vite.config.ts', 'package.json']),
      );

      // 4. `doctor` now exits 0 with zero CSS errors, and `migrate --check` exits 0.
      const doctorAfter = Bun.spawnSync([process.execPath, cliEntry, 'doctor', tmp], {
        stdout: 'pipe',
        stderr: 'pipe',
      });
      expect(doctorAfter.exitCode).toBe(0);

      const migrateCheckAfter = Bun.spawnSync(
        [process.execPath, cliEntry, 'migrate', tmp, '--check'],
        { stdout: 'pipe', stderr: 'pipe' },
      );
      expect(migrateCheckAfter.exitCode).toBe(0);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
