import { createElement } from 'react';
import type { Preview } from '@storybook/react';
import { PayloadExperimentProvider } from '../src/components/payload/PayloadExperiment.jsx';
import { InspectrTheme } from '../src/components/ui/theme.jsx';
import { resolveCaptureTheme } from '../stories/captureTheme.js';
import '../src/styles/global.css';

const preview: Preview = {
  globalTypes: {
    payloadViewer: {
      description: 'Internal payload viewer comparison, Monaco stays the default',
      toolbar: {
        icon: 'markup',
        title: 'Payload viewer',
        items: [
          { value: 'off', title: 'Monaco (default)' },
          { value: 'compare', title: 'Internal comparison' }
        ]
      }
    }
  },
  initialGlobals: { payloadViewer: 'off' },
  decorators: [
    (Story, context) => {
      const story = createElement(
        PayloadExperimentProvider,
        { enabled: context.globals.payloadViewer === 'compare' },
        createElement(Story)
      );
      const captureTheme = resolveCaptureTheme(null);
      return captureTheme
        ? createElement(
            InspectrTheme,
            { theme: captureTheme, className: 'min-h-screen bg-background text-foreground' },
            story
          )
        : story;
    }
  ],
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } }
  }
};
export default preview;
