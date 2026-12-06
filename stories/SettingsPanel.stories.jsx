import React, { useEffect } from 'react';
import SettingsPanel from '../src/components/operations/SettingsPanel.jsx';
import { InspectrProvider, useInspectr } from '../src/context/InspectrContext';
import { InspectrTheme } from '../src/components/ui/theme';

export default {
  title: 'Components/Settings/SettingsPanel',
  component: SettingsPanel,
  argTypes: {
    connectionStatus: {
      control: { type: 'select' },
      options: ['connected', 'reconnecting', 'disconnected']
    },
    apiEndpoint: { control: 'text' },
    channelCode: { control: 'text' },
    channel: { control: 'text' }
  }
};

const Wrapper = ({ connectionStatus, apiEndpoint, channelCode, channel, placement }) => {
  const ctx = useInspectr();
  useEffect(() => {
    ctx.setConnectionStatus(connectionStatus);
    ctx.setApiEndpoint(apiEndpoint);
    ctx.setChannelCode(channelCode);
    ctx.setChannel(channel);
  }, [connectionStatus, apiEndpoint, channelCode, channel]);
  return <SettingsPanel placement={placement} />;
};

const Template = (args) => (
  <InspectrProvider>
    <Wrapper {...args} />
  </InspectrProvider>
);

export const Default = Template.bind({});
Default.args = {
  connectionStatus: 'disconnected',
  apiEndpoint: '',
  channelCode: '',
  channel: ''
};

export const Connected = Template.bind({});
Connected.args = {
  connectionStatus: 'connected',
  apiEndpoint: 'https://example.com/api',
  channelCode: 'ABC123',
  channel: 'Channel1'
};

export const Reconnecting = Template.bind({});
Reconnecting.args = {
  connectionStatus: 'reconnecting',
  apiEndpoint: 'https://example.com/api',
  channelCode: 'XYZ789',
  channel: 'Channel2'
};

const HeaderTemplate = ({ theme, ...args }) => (
  <InspectrTheme theme={theme} className="min-h-[480px] bg-background p-4 text-foreground">
    <InspectrProvider>
      <div className="flex justify-end">
        <Wrapper {...args} placement="header" />
      </div>
    </InspectrProvider>
  </InspectrTheme>
);

export const HeaderLight = {
  render: HeaderTemplate,
  args: {
    theme: 'light',
    connectionStatus: 'connected',
    apiEndpoint: 'https://api.inspectr.test',
    channel: 'staging',
    channelCode: ''
  }
};
export const HeaderDark = {
  ...HeaderLight,
  args: { ...HeaderLight.args, theme: 'dark' }
};
