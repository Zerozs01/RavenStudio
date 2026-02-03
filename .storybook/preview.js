// Import Tailwind CSS for Storybook
import '../src/index.css';

/** @type { import('@storybook/react-vite').Preview } */
const preview = {
  parameters: {
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#080808' },
        { name: 'darker', value: '#050505' },
        { name: 'light', value: '#f5f5f5' },
      ],
    },
  },
};

export default preview;