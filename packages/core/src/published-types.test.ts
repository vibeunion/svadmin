import { existsSync } from 'node:fs';
import { expect, test } from 'bun:test';

test('published source consumers receive the CSV parser declarations without dev dependencies', async () => {
  const manifest = await Bun.file(new URL('../package.json', import.meta.url)).json();
  expect(manifest.types).toBe('src/index.ts');
  expect(manifest.dependencies.papaparse).toBeDefined();
  expect(manifest.dependencies['@types/papaparse']).toBe('^5.5.2');
  expect(manifest.peerDependencies?.['@types/papaparse']).toBeUndefined();
});

test('package.json exports all 15 extended locales and R5 runtime subpaths to valid files', async () => {
  const manifest = await Bun.file(new URL('../package.json', import.meta.url)).json();
  const requiredSubpaths = [
    './locales/zh-TW', './locales/ja-JP', './locales/ko-KR',
    './locales/ar-EG', './locales/de-DE', './locales/fr-FR',
    './locales/es-ES', './locales/pt-BR', './locales/ru-RU',
    './locales/it-IT', './locales/nl-NL', './locales/vi-VN',
    './locales/th-TH', './locales/id-ID', './locales/he-IL',
    './request', './useRequest', './model', './access',
    './route-tabs', './micro-app', './admin-config',
  ];

  for (const subpath of requiredSubpaths) {
    const entry = manifest.exports?.[subpath];
    expect(entry, `missing export ${subpath}`).toBeDefined();
    expect(existsSync(new URL(`../${entry.default}`, import.meta.url))).toBe(true);
    expect(existsSync(new URL(`../${entry.types}`, import.meta.url))).toBe(true);
  }
});
