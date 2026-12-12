import { createElement } from 'react';
import type { Preview } from '@storybook/react';
import { PayloadExperimentProvider } from '../src/components/payload/PayloadExperiment.jsx';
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
    (Story, context) =>
      createElement(
        PayloadExperimentProvider,
        { enabled: context.globals.payloadViewer === 'compare' },
        createElement(Story)
      )
  ],
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } }
  }
};
export default preview;
