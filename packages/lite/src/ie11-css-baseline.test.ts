import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'bun:test';

const SRC_ROOT = fileURLToPath(new URL('.', import.meta.url));

function collectStyleSources(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      collectStyleSources(full, out);
    } else if (
      (entry.endsWith('.svelte') || entry.endsWith('.css')) &&
      !entry.includes('.test.')
    ) {
      out.push(full);
    }
  }
  return out;
}

function extractCss(filePath: string): string {
  const raw = readFileSync(filePath, 'utf8');
  if (filePath.endsWith('.css')) {
    return raw.replace(/\/\*[\s\S]*?\*\//g, '');
  }
  const styleBlocks = [...raw.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1] ?? '');
  const inlineStyles = [...raw.matchAll(/\bstyle="([^"]*)"/g)].map((m) => m[1] ?? '');
  return [...styleBlocks, ...inlineStyles].join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
}

describe('Lite IE11 CSS static baseline contract', () => {
  const files = collectStyleSources(SRC_ROOT);

  it('scans the full @svadmin/lite stylesheet and component surface', () => {
    expect(files.length).toBeGreaterThanOrEqual(300);
  });

  it('forbids CSS Grid, gap, place-*, inset, logical box properties, modern color functions, and unguarded CSS variables', () => {
    const violations: string[] = [];
    const rules: ReadonlyArray<readonly [string, RegExp, ((rel: string) => boolean)?]> = [
      ['CSS Grid (display: grid / inline-grid / grid-template)', /\bdisplay\s*:\s*(?:inline-)?grid\b|\bgrid-template(?:-(?:columns|rows|areas))?\s*:/],
      ['Flex/Grid gap', /(?:^|[;{\s])(?:row-|column-)?gap\s*:/],
      ['Box alignment shorthands (place-* / justify-items)', /\b(?:place-(?:items|content|self)|justify-items)\s*:/],
      ['Logical inset shorthand', /(?:^|[;{\s])inset(?:-[a-z-]+)?\s*:/],
      ['CSS Logical Properties (inline/block margin/padding/border/size)', /\b(?:margin|padding|border)-(?:inline|block)(?:-[a-z]+)?\s*:|\b(?:min-|max-)?(?:inline|block)-size\s*:/],
      ['CSS Custom Properties (var(--*)) outside opt-in lite-code-theme.css', /var\(--/, (rel) => rel === 'lite-code-theme.css'],
      ['CSS Color 4 (oklch / oklab / color-mix / space-separated rgb)', /\b(?:oklch|oklab|color-mix)\s*\(|rgba?\(\s*\d+\s+\d+\s+\d+/],
      ['Modern sizing functions (clamp / aspect-ratio)', /\bclamp\s*\(|\baspect-ratio\s*:/],
    ];

    for (const file of files) {
      const rel = relative(SRC_ROOT, file).replace(/\\/g, '/');
      const css = extractCss(file);
      if (!css.trim()) continue;
      for (const [label, pattern, isAllowed] of rules) {
        if (isAllowed?.(rel)) continue;
        if (pattern.test(css)) {
          violations.push(`${rel}: ${label}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
