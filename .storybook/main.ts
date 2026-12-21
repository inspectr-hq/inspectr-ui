import type { StorybookConfig } from '@storybook/react-vite';
import { storyCapturePlugin } from './capture-middleware.mjs';

const config: StorybookConfig = {
  stories: ['../src/**/*.mdx', '../stories/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  addons: [],
  framework: {
    name: '@storybook/react-vite',
    options: {}
  },
  viteFinal: async (config) => {
    config.plugins = [...(config.plugins || []), storyCapturePlugin()];
    return config;
  }
};

export default config;
