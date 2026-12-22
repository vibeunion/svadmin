import { describe, expect, test } from 'bun:test';
import {
  buildZeroFoucThemeScript,
  createZeroFoucThemeHandle,
} from '../src/server';

describe('@svadmin/sveltekit Zero-FOUC SSR theme handle', () => {
  test('injects XSS-safe synchronous theme/density/colorScheme hydration script into <head> and reads SSR cookies', async () => {
    const handle = createZeroFoucThemeHandle({
      defaultTheme: 'enterprise',
      defaultDensity: 'comfortable',
      defaultColorScheme: 'system',
    });

    const response = await handle({
      event: {
        cookies: {
          get(name: string) {
            if (name === 'svadmin-theme') return 'midnight';
            if (name === 'svadmin-density') return 'compact';
            if (name === 'svadmin-color-scheme') return 'dark';
            return undefined;
          },
        },
      } as Parameters<typeof handle>[0]['event'],
      resolve: async (_event, options) => {
        const rawHtml = '<!doctype html><html><head><meta charset="utf-8"></head><body><main>App</main></body></html>';
        const transformed = options?.transformPageChunk
          ? options.transformPageChunk({ html: rawHtml, done: true })
          : rawHtml;
        return new Response(transformed ?? rawHtml, {
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      },
    });

    const html = await response.text();
    expect(html).toContain('<script data-svadmin-zero-fouc="true">');
    expect(html).toContain('"midnight"');
    expect(html).toContain('"compact"');
    expect(html).toContain('"dark"');
    expect(html.indexOf('data-svadmin-zero-fouc')).toBeLessThan(html.indexOf('</head>'));
  });

  test('rejects unsafe closing script tags in untrusted inputs via strict identifier allowlist and remains idempotent', async () => {
    const script = buildZeroFoucThemeScript({
      defaultTheme: 'bad</script><script>alert(1)</script>',
    });
    expect(script).not.toContain('</script>');
    expect(script).not.toContain('alert(1)');
    expect(script).toContain('theme="default"');

    const handle = createZeroFoucThemeHandle();
    const alreadyInjected = '<html><head><script data-svadmin-zero-fouc="true">/*existing*/</script></head><body></body></html>';
    const res = await handle({
      event: { cookies: { get: () => '</script>' } } as Parameters<typeof handle>[0]['event'],
      resolve: async (_ev, opts) => {
        const out = opts?.transformPageChunk
          ? opts.transformPageChunk({ html: alreadyInjected, done: true })
          : alreadyInjected;
        return new Response(out ?? alreadyInjected);
      },
    });
    const text = await res.text();
    expect(text.split('data-svadmin-zero-fouc')).toHaveLength(2);
  });
});
