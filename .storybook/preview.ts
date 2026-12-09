import '../packages/ui/src/app.css';

/** @type { import('@storybook/svelte').Preview } */
const preview = {
  tags: ['autodocs'],
  parameters: {
    controls: {
      expanded: true,
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      default: 'light',
      values: [
        { name: 'light', value: '#ffffff' },
        { name: 'dark', value: '#0a0a0a' },
      ],
    },
    a11y: {
      test: 'todo',
    },
  },
};

export default preview;
