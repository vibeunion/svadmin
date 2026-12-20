import { existsSync } from 'node:fs';
import { defineConfig, type PluginOption } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';

async function resolveMockPlugin(command: 'serve' | 'build'): Promise<PluginOption[]> {
  if (command !== 'serve' || process.env['SVADMIN_MOCK'] === 'false') {
    return [];
  }
  const hasMockArtifacts = existsSync('mock') || existsSync('svadmin.schema.json');
  if (process.env['SVADMIN_MOCK'] !== 'true' && !hasMockArtifacts) {
    return [];
  }
  try {
    const { svadminMockVitePlugin } = await import('@svadmin/create/vite-mock-plugin');
    return [svadminMockVitePlugin() as PluginOption];
  } catch {
    return [];
  }
}

async function resolveDevtoolsPlugin(command: 'serve' | 'build'): Promise<PluginOption[]> {
  if (command !== 'serve' || process.env['SVADMIN_DEVTOOLS'] === 'false') {
    return [];
  }
  try {
    const { svadminDevtoolsVitePlugin } = await import('@svadmin/devtools/vite');
    return [svadminDevtoolsVitePlugin() as PluginOption];
  } catch {
    return [];
  }
}

export default defineConfig(async ({ command }) => ({
  plugins: [
    tailwindcss(),
    svelte(),
    ...(await resolveMockPlugin(command)),
    ...(await resolveDevtoolsPlugin(command)),
  ],
  server: {
    port: 5174,
    proxy: {
      '/api': { target: 'http://127.0.0.1:3100', changeOrigin: true },
    },
  },
  optimizeDeps: {
    exclude: ['@svadmin/core', '@svadmin/ai-elements', '@svadmin/ui', '@svadmin/supabase'],
  },
  build: {
    cssMinify: 'esbuild',
    chunkSizeWarningLimit: 1500,
  },
}));
