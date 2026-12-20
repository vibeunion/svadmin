/** @type { import('@storybook/svelte-vite').StorybookConfig } */
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';

const config = {
  stories: [
    '../packages/ui/stories/**/*.stories.@(svelte|ts)',
  ],
  addons: [
    '@storybook/addon-a11y',
  ],
  framework: {
    name: '@storybook/svelte-vite',
    options: {
      docgen: true,
    },
  },
  docs: {
    autodocs: 'tag',
  },
  async viteFinal(viteConfig) {
    const existing = viteConfig.plugins ?? [];
    const docgenPlugins = [];
    const otherPlugins = [];
    for (const plugin of existing) {
      if (
        plugin &&
        typeof plugin === 'object' &&
        'name' in plugin &&
        plugin.name === 'storybook:svelte-docgen-plugin'
      ) {
        docgenPlugins.push(plugin);
      } else {
        otherPlugins.push(plugin);
      }
    }
    return {
      ...viteConfig,
      plugins: [tailwindcss(), svelte(), ...otherPlugins, ...docgenPlugins],
    };
  },
};

export default config;
