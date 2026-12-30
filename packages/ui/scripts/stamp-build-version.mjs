import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
assert.ok(typeof version === 'string' && version.length > 0, 'UI package version is required');

const componentPath = new URL('../dist/components/AboutSettings.svelte', import.meta.url);
const component = readFileSync(componentPath, 'utf8');
const placeholder = "const buildVersion = '__SVADMIN_VERSION__';";
const declaration = `const buildVersion = ${JSON.stringify(version)};`;
assert.ok(
  component.includes(placeholder) || component.includes(declaration),
  'AboutSettings build version placeholder is missing; rebuild the package first',
);

writeFileSync(componentPath, component.replace(placeholder, declaration), 'utf8');

// Normalize `@source "./recipes.ts"` and token-class sources to emitted JS in `dist/tailwind.css`.
const distTailwindPath = fileURLToPath(new URL('../dist/tailwind.css', import.meta.url));
if (existsSync(distTailwindPath)) {
  const tailwindCss = readFileSync(distTailwindPath, 'utf8');
  writeFileSync(
    distTailwindPath,
    tailwindCss
      .replace('@source "./recipes.ts";', '@source "./recipes.js";')
      .replace('@source "./component-token-classes.ts";', '@source "./component-token-classes.js";'),
    'utf8',
  );
}

console.info(`[stamp-build-version] embedded UI package version ${version} and finalized dist/tailwind.css`);
