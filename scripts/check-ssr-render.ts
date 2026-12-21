/**
 * 纯 Node 无 DOM 全局变量（Zero-Window / Zero-Document）SSR 渲染烟雾门禁。
 * 验证 @svadmin/ui、@svadmin/surface/svelte、@svadmin/ai-elements 与 @svadmin/sveltekit/server
 * 在真实服务端 SSR 环境（无 window / document / localStorage / ResizeObserver）下零报错渲染。
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { lucideDirectImports } from './vitest-lucide-plugin.ts';

if ('Bun' in globalThis && process.env['SVADMIN_SSR_IN_NODE'] !== '1') {
  const scriptPath = fileURLToPath(import.meta.url);
  const res = spawnSync(process.env['NODE_BINARY'] ?? 'node', ['--experimental-strip-types', scriptPath], {
    stdio: 'inherit',
    env: { ...process.env, SVADMIN_SSR_IN_NODE: '1' },
  });
  process.exit(res.status ?? 1);
}

if (typeof globalThis.window !== 'undefined' || typeof globalThis.document !== 'undefined') {
  throw new Error('SSR gate requires a pure server runtime without window or document globals.');
}

const repoRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));

async function main(): Promise<void> {
  const startedAt = performance.now();
  const vite = await createServer({
    root: repoRoot,
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true },
    plugins: [svelte(), lucideDirectImports()],
    resolve: {
      alias: [
        { find: /^@svadmin\/ui\/(.+)$/, replacement: `${resolve(repoRoot, 'packages/ui/src')}/$1` },
        { find: '@svadmin/ui', replacement: resolve(repoRoot, 'packages/ui/src/index.ts') },
        { find: '@svadmin/surface/openui', replacement: resolve(repoRoot, 'packages/surface/src/openui.ts') },
        { find: '@svadmin/surface/svelte', replacement: resolve(repoRoot, 'packages/surface/src/svelte.ts') },
        { find: '@svadmin/surface', replacement: resolve(repoRoot, 'packages/surface/src/index.ts') },
        { find: '@svadmin/ai-elements/contracts', replacement: resolve(repoRoot, 'packages/ai-elements/src/contracts.ts') },
        { find: '@svadmin/ai-elements', replacement: resolve(repoRoot, 'packages/ai-elements/src/index.ts') },
        { find: '@svadmin/sveltekit/server', replacement: resolve(repoRoot, 'packages/sveltekit/src/server.ts') },
      ],
    },
    ssr: {
      noExternal: [
        /^@svadmin\//,
        '@tanstack/svelte-query',
        '@xyflow/svelte',
        '@xyflow/system',
        'streamdown-svelte',
        'katex',
        'bits-ui',
        'runed',
        'svelte-toolbelt',
        /^svelte(\/|$)/,
        /^@lucide\//,
        /^@svar-ui\//,
      ],
    },
  });

  try {
    const { render } = (await vite.ssrLoadModule('svelte/server')) as typeof import('svelte/server');
    const checks: Array<{ name: string; run: () => Promise<void> }> = [
      {
        name: '@svadmin/ui zero-fouc theme hydration script & SvelteKit handle',
        run: async () => {
          const mod = await vite.ssrLoadModule('/packages/ui/src/zero-fouc-theme.ts');
          const script = mod.buildZeroFoucThemeScript({ defaultTheme: 'ocean', defaultDensity: 'compact' });
          assert.ok(typeof script === 'string' && script.includes('setAttribute("data-theme"'));

          const kitMod = await vite.ssrLoadModule('/packages/sveltekit/src/zero-fouc-handle.ts');
          const handle = kitMod.createZeroFoucThemeHandle({ defaultColorScheme: 'dark' });
          const res = await handle({
            event: { cookies: { get: () => undefined } },
            resolve: async (_ev: unknown, opts?: { transformPageChunk?: (input: { html: string; done: boolean }) => string }) => {
              const html = opts?.transformPageChunk
                ? opts.transformPageChunk({ html: '<!doctype html><html><head><title>SSR</title></head><body></body></html>', done: true })
                : '';
              return new Response(html, { headers: { 'content-type': 'text/html' } });
            },
          });
          const body = await res.text();
          assert.ok(body.includes('svadmin-zero-fouc'), 'Expected zero-fouc script injected into <head>');
        },
      },
      {
        name: '@svadmin/ui core controls & data display SSR',
        run: async () => {
          const Button = (await vite.ssrLoadModule('/packages/ui/src/components/ui/button/button.svelte')).default;
          const Input = (await vite.ssrLoadModule('/packages/ui/src/components/ui/input/input.svelte')).default;
          const Checkbox = (await vite.ssrLoadModule('/packages/ui/src/components/ui/checkbox/checkbox.svelte')).default;
          const Progress = (await vite.ssrLoadModule('/packages/ui/src/components/ui/progress/progress.svelte')).default;
          const EmptyState = (await vite.ssrLoadModule('/packages/ui/src/components/EmptyState.svelte')).default;
          const Statistic = (await vite.ssrLoadModule('/packages/ui/src/components/Statistic.svelte')).default;
          const TypographyText = (await vite.ssrLoadModule('/packages/ui/src/components/TypographyText.svelte')).default;

          assert.ok(render(Button, { props: { classNames: { root: 'ssr-btn' } } }).body.includes('ssr-btn'));
          assert.ok(render(Input, { props: { value: 'hello-ssr' } }).body.includes('hello-ssr'));
          assert.ok(render(Checkbox, { props: { checked: true, classNames: { root: 'ssr-chk' } } }).body.includes('ssr-chk'));
          assert.ok(render(Progress, { props: { value: 64, classNames: { root: 'ssr-prog' } } }).body.includes('ssr-prog'));
          assert.ok(render(EmptyState, { props: { title: 'No records', classNames: { root: 'ssr-empty' } } }).body.includes('No records'));
          assert.ok(render(Statistic, { props: { title: 'Revenue', value: 1280, classNames: { root: 'ssr-stat' } } }).body.includes('Revenue'));
          const ellipsisOut = render(TypographyText, {
            props: {
              text: 'contract-archive-2026-final-signed.pdf',
              copyable: true,
              ellipsis: { suffixCount: 10, maxChars: 22 },
            },
          });
          assert.ok(ellipsisOut.body.includes('signed.pdf'));
        },
      },
      {
        name: '@svadmin/ui Tree, Cascader, VirtualTable & ThemeDesignLabPanel SSR',
        run: async () => {
          const Tree = (await vite.ssrLoadModule('/packages/ui/src/components/Tree.svelte')).default;
          const Cascader = (await vite.ssrLoadModule('/packages/ui/src/components/Cascader.svelte')).default;
          const VirtualTable = (await vite.ssrLoadModule('/packages/ui/src/components/VirtualTable.svelte')).default;
          const ThemeDesignLabPanel = (await vite.ssrLoadModule('/packages/ui/src/components/ThemeDesignLabPanel.svelte')).default;

          const treeHtml = render(Tree, {
            props: {
              checkable: true,
              checkedStrategy: 'parent',
              nodes: [{ id: 'dept', label: 'Engineering', children: [{ id: 'fe', label: 'Frontend' }] }],
              checkedKeys: ['dept'],
            },
          }).body;
          assert.ok(treeHtml.includes('Engineering'));

          const cascaderHtml = render(Cascader, {
            props: {
              multiple: true,
              checkedStrategy: 'parent',
              options: [{ value: 'apac', label: 'APAC', children: [{ value: 'sg', label: 'Singapore' }] }],
              value: [['apac', 'sg']],
            },
          }).body;
          assert.ok(cascaderHtml.includes('APAC') || cascaderHtml.includes('Singapore'));

          const vtableHtml = render(VirtualTable, {
            props: {
              columns: [{ key: 'name', label: 'Name' }],
              childrenKey: 'subRows',
              defaultExpandAllRows: true,
              columnWidthsStorageKey: 'ssr-vtable-widths',
              items: [{ id: '1', name: 'Root Row', subRows: [{ id: '1-1', name: 'Child Row' }] }],
            },
          }).body;
          assert.ok(vtableHtml.includes('Root Row') && vtableHtml.includes('Child Row'));

          const labHtml = render(ThemeDesignLabPanel, { props: { brandColor: '#2563eb' } }).body;
          assert.ok(labHtml.includes('#2563eb') || labHtml.length > 100);
        },
      },
      {
        name: '@svadmin/surface LiveOpenUISurfaceBridge & @svadmin/ai-elements Response/ThoughtChain/CopilotPanel SSR',
        run: async () => {
          const policy = {
            resources: {
              orders: { readFields: ['id', 'amount', 'status'], maxPageSize: 50 },
            },
          };
          const dsl1 = [
            'root = Surface("ops_1", "SSR Live Surface", [s1], [m1])',
            's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":10})',
            'm1 = Metric("kpi_1", "Live Revenue +18%", "number", null, "s1", 6)',
          ].join('\n');
          const LiveBridge = (await vite.ssrLoadModule('/packages/surface/src/components/LiveOpenUISurfaceBridge.svelte')).default;
          const bridgeHtml = render(LiveBridge, {
            props: {
              policy,
              dsl: dsl1,
              streaming: false,
            },
          }).body;
          assert.ok(bridgeHtml.includes('SSR Live Surface') && bridgeHtml.includes('Live Revenue +18%'));

          const installer = await vite.ssrLoadModule('/packages/surface/src/live-bridge-installer.ts');
          const uninstall = installer.installLiveOpenUISurfaceBridge({ policy });

          try {
            const ThoughtChain = (await vite.ssrLoadModule('/packages/ai-elements/src/components/ThoughtChain.svelte')).default;
            const Response = (await vite.ssrLoadModule('/packages/ai-elements/src/components/Response.svelte')).default;
            const CopilotPanel = (await vite.ssrLoadModule('/packages/ai-elements/src/components/CopilotPanel.svelte')).default;

            const chainHtml = render(ThoughtChain, {
              props: {
                items: [{ key: 'step-1', title: 'Tool · fetchMetrics', status: 'success', durationMs: 42 }],
                classNames: { root: 'ssr-chain' },
              },
            }).body;
            assert.ok(chainHtml.includes('ssr-chain') && chainHtml.includes('fetchMetrics'));

            const dsl2 = [
              'root = Surface("ops_2", "Mounted Bridge Surface", [s1], [m1])',
              's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":10})',
              'm1 = Metric("kpi_2", "Throughput 99.9%", "number", null, "s1", 6)',
            ].join('\n');
            const responseHtml = render(Response, {
              props: {
                streaming: false,
                text: `\`\`\`openui\n${dsl2}\n\`\`\``,
              },
            }).body;
            assert.ok(responseHtml.includes('live-openui-surface-bridge') && responseHtml.includes('Throughput 99.9%'));

            const copilotHtml = render(CopilotPanel, {
              props: {
                open: true,
                autoAnalyzeOnOpen: false,
                classNames: { root: 'ssr-copilot-root' },
              },
            }).body;
            assert.ok(copilotHtml.includes('ssr-copilot-root') && copilotHtml.includes('Copilot'));

            const OpenUIDevtools = (await vite.ssrLoadModule('/packages/surface/src/components/OpenUIDevtools.svelte')).default;
            const devtoolsHtml = render(OpenUIDevtools, {
              props: {
                policy,
                dsl: dsl2,
              },
            }).body;
            assert.ok(devtoolsHtml.includes('OpenUI DevTools') && devtoolsHtml.includes('Throughput 99.9%'));

            const CopilotConversationsDrawer = (
              await vite.ssrLoadModule('/packages/ai-elements/src/components/CopilotConversationsDrawer.svelte')
            ).default;
            const drawerHtml = render(CopilotConversationsDrawer, {
              props: {
                sessions: [
                  {
                    id: 'sess-1',
                    title: 'SSR Audit Session',
                    createdAt: 1700000000000,
                    updatedAt: 1700000060000,
                    turns: [],
                  },
                ],
                activeSessionId: 'sess-1',
                onSelectSession: () => {},
                onNewSession: () => {},
                onDeleteSession: () => {},
              },
            }).body;
            assert.ok(drawerHtml.includes('SSR Audit Session'));
          } finally {
            uninstall();
          }
        },
      },
    ];

    for (const check of checks) {
      await check.run();
      console.info(`✓ SSR passed: ${check.name}`);
    }

    assert.equal(typeof globalThis.window, 'undefined', 'window must remain undefined after SSR checks');
    assert.equal(typeof globalThis.document, 'undefined', 'document must remain undefined after SSR checks');
    console.info(`\nAll ${checks.length} pure-server SSR checks passed in ${((performance.now() - startedAt) / 1000).toFixed(2)}s.`);
  } finally {
    await vite.close();
  }
}

await main();
