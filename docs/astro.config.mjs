import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import starlightLlmsTxt from 'starlight-llms-txt';
import starlightImageZoom from 'starlight-image-zoom';
import starlightLinksValidator from 'starlight-links-validator';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://svadmin.nestjs.cn',
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    processor: unified({
      gfm: true,
      smartypants: true,
    }),
  },
  integrations: [
    svelte(),
    starlight({
      plugins: [
        starlightLlmsTxt({
          projectName: 'SVAdmin',
          description:
            'Headless, TypeBox-validated, Agent-Ready admin framework for Svelte 5 with DataProvider isolation, enterprise UI components, and built-in WebMCP page tools.',
          details: [
            'Key architectural invariants for AI coding and browser agents:',
            '- Svelte 5 Runes only (`$props`, `$state`, `$derived`, `$effect`); legacy Svelte 4 `export let` and `$:` reactive statements are prohibited.',
            '- All resource records, mutations, commands, and browser-storage drafts use closed TypeBox schemas (`defineResource`, `defineCommand`, `defineDraftContract`).',
            '- Views never call unmanaged `fetch()` or `axios` directly; route all reads and writes through `DataProvider` hooks (`useList`, `useOne`, `useForm`, `useCreate`, `useUpdate`, `useDelete`).',
            '- Built-in `AutoTable` and `AutoForm` components automatically expose live W3C WebMCP (`document.modelContext` / `window.__SVADMIN_AGENT__`) tools separating safe draft prefill (`fill`) from confirmation-gated commits (`submit`).',
          ].join('\n'),
          rawContent: true,
          promote: [
            'index*',
            'guides/introduction*',
            'guides/quick-start*',
            'guides/core-hooks-contract*',
            'guides/declarative-surface*',
            'guides/reactive-surface*',
            'guides/agent-ready-web*',
            'guides/ai-mcp-and-openui*',
            'guides/browser-storage*',
          ],
          demote: [
            'guides/migration*',
            'guides/*-migration*',
            'guides/comparison*',
            'guides/reference-targets*',
            'guides/playground*',
          ],
          exclude: [
            'components/api-catalog*',
            'components/interactive-catalog*',
            'components/core/**',
            'guides/migration*',
            'guides/*-migration*',
            'guides/comparison*',
            'guides/ecosystem-coverage*',
            'guides/playground*',
            'guides/reference-targets*',
          ],
          customSets: [
            {
              label: 'Core Architecture & Hooks',
              description:
                'Resource contracts, TypeBox schemas, strict DataProvider hooks, controlled IndexedDB browser storage, and runtime context',
              paths: [
                'guides/introduction*',
                'guides/quick-start*',
                'guides/resource-type-registry*',
                'guides/declarative-surface*',
                'guides/reactive-surface*',
                'guides/core-hooks-contract*',
                'guides/browser-storage*',
                'guides/flow*',
                'hooks/**',
                'reference/**',
              ],
            },
            {
              label: 'UI Components & App Shell',
              description:
                'AutoTable, 2D VirtualTable, AutoForm, AppShell, semantic DOM slots, enterprise layouts, feedback primitives, charts, and design tokens',
              paths: [
                'components/crud-pages*',
                'components/virtual-table*',
                'components/app-shell*',
                'components/content-components*',
                'components/buttons*',
                'components/autosave*',
                'components/feedback*',
                'components/enterprise*',
                'components/charts*',
                'components/ai-components*',
                'components/ecosystem-adapters*',
                'components/rich-content*',
                'components/templates*',
                'components/component-tokens*',
                'components/semantic-slots*',
              ],
            },
            {
              label: 'Providers & Backend Adapters',
              description:
                'DataProvider, AuthProvider, AccessControl (OpenFGA/Casbin/Cerbos), SvelteKit SSR/Form Actions, PostgREST, Elysia, and SupaCloud adapters',
              paths: ['providers/**'],
            },
            {
              label: 'Agent-Ready Web, WebMCP & DevTools',
              description:
                'Automatic /llms.txt & /.well-known/model-context.json discovery, live WebMCP page tools, MCP server, and AI interface generation',
              paths: [
                'guides/agent-ready-web*',
                'guides/ai-mcp-and-openui*',
                'guides/interface-generation*',
                'guides/devtools*',
                'components/ai-components*',
              ],
            },
          ],
        }),
        starlightImageZoom(),
        starlightLinksValidator(),
      ],
      customCss: ['./src/styles/custom.css'],
      title: 'svadmin',
      description: 'Headless admin framework for Svelte 5',
      head: [
        {
          tag: 'style',
          attrs: { is: 'inline' },
          content: `
            html:not([data-theme-ready]) { visibility: hidden; }
            @media (scripting: none) { html:not([data-theme-ready]) { visibility: visible; } }
          `,
        },
        {
          tag: 'script',
          attrs: { is: 'inline' },
          content: `
            (function() {
              var root = document.documentElement;
              var theme = typeof localStorage !== 'undefined' && localStorage.getItem('starlight-theme');
              var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
              var resolvedTheme = theme === 'dark' || (!theme && prefersDark) ? 'dark' : 'light';
              root.dataset.theme = resolvedTheme;
              // 主题确定后再显示页面，避免浅色/深色之间的闪屏。
              root.dataset.themeReady = 'true';
            })();
          `,
        },
      ],
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        'zh-cn': { label: '简体中文', lang: 'zh-CN' },
      },
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/vibeunion/svadmin' },
      ],
      editLink: {
        baseUrl: 'https://github.com/vibeunion/svadmin/edit/main/docs/',
      },
      sidebar: [
        {
          label: 'Getting Started',
          translations: { 'zh-CN': '快速上手' },
          items: [
            { slug: 'guides/introduction' },
            { slug: 'guides/quick-start' },
            { slug: 'guides/standalone-adoption' },
            { slug: 'guides/resource-type-registry' },
            { slug: 'guides/declarative-surface' },
            { slug: 'guides/reactive-surface' },
            { slug: 'guides/flow' },
            { slug: 'guides/core-hooks-contract' },
            { slug: 'guides/browser-storage' },
            { slug: 'guides/agent-ready-web' },
            { slug: 'guides/ai-mcp-and-openui' },
            { slug: 'guides/design-principles' },
            { slug: 'guides/reference-targets' },
            { slug: 'guides/interface-generation' },
            { slug: 'guides/comparison' },
            { slug: 'guides/playground' },
            { slug: 'guides/ecosystem-coverage' },
            { slug: 'guides/packages-overview' },
            { slug: 'guides/cli-reference' },
            { slug: 'guides/devtools' },
            { slug: 'guides/i18n-rtl' },
            { slug: 'guides/swizzle' },
            { slug: 'guides/lite' },
            { slug: 'guides/accessibility' },
            { slug: 'guides/migration' },
            { slug: 'guides/enterprise-component-migration' },
            { slug: 'guides/no-any-migration' },
          ],
        },
        {
          label: 'Providers',
          translations: { 'zh-CN': '提供器' },
          items: [
            { slug: 'providers/data-provider' },
            { slug: 'providers/jsonapi' },
            { slug: 'providers/meilisearch' },
            { slug: 'providers/typesense' },
            { slug: 'providers/postgrest' },
            { slug: 'providers/pocketbase' },
            { slug: 'providers/refine-adapter' },
            { slug: 'providers/auth' },
            { slug: 'providers/auth0' },
            { slug: 'providers/kinde' },
            { slug: 'providers/router' },
            { slug: 'providers/live' },
            { slug: 'providers/ably' },
            { slug: 'providers/sse' },
            { slug: 'providers/clickhouse' },
            { slug: 'providers/openfga' },
            { slug: 'providers/casbin' },
            { slug: 'providers/cerbos' },
            { slug: 'providers/elysia' },
            { slug: 'providers/drizzle' },
            { slug: 'providers/sso' },
            { slug: 'providers/auth-utils' },
            { slug: 'providers/storage' },
            { slug: 'providers/clerk' },
            { slug: 'providers/elasticsearch' },
            { slug: 'providers/pusher' },
            { slug: 'providers/sveltekit' },
            { slug: 'providers/qdrant' },
            { slug: 'providers/keycloak' },
            { slug: 'providers/supacloud' },
            { slug: 'providers/webhooks' },
          ],
        },
        {
          label: 'Hooks',
          items: [
            { slug: 'hooks/data' },
            { slug: 'hooks/auth' },
            { slug: 'hooks/form-table' },
            { slug: 'hooks/browser' },
            { slug: 'hooks/runtime' },
          ],
        },
        {
          label: 'Components',
          translations: { 'zh-CN': '组件' },
          items: [
            { slug: 'components/crud-pages' },
            { slug: 'components/app-shell' },
            { slug: 'components/content-components' },
            { slug: 'components/buttons' },
            { slug: 'components/autosave' },
            { slug: 'components/feedback' },
            { slug: 'components/enterprise' },
            { slug: 'components/charts' },
            { slug: 'components/ai-components' },
            { slug: 'components/ecosystem-adapters' },
            { slug: 'components/rich-content' },
            { slug: 'components/templates' },
            { slug: 'components/virtual-table' },
            { slug: 'components/interactive-catalog' },
            { slug: 'components/component-tokens' },
            { slug: 'components/semantic-slots' },
            { slug: 'components/api-catalog' },
            {
              label: 'Core Component Demos',
              translations: { 'zh-CN': '核心组件独立页' },
              collapsed: true,
              items: [
                { slug: 'components/core/auto-table' },
                { slug: 'components/core/pro-form' },
                { slug: 'components/core/query-filter' },
                { slug: 'components/core/modal-drawer' },
                { slug: 'components/core/tabs' },
                { slug: 'components/core/tree' },
                { slug: 'components/core/date-picker' },
                { slug: 'components/core/select-cascader' },
                { slug: 'components/core/file-upload' },
                { slug: 'components/core/pro-card' },
              ],
            },
          ],
        },
        {
          label: 'Reference',
          translations: { 'zh-CN': '参考' },
          items: [{ slug: 'reference/configuration' }],
        },
      ],
    }),
  ],
});
