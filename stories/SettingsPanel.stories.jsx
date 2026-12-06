import React, { useEffect, useRef, useState } from 'react';
import SettingsPanel from '../src/components/operations/SettingsPanel.jsx';
import InspectrContext, { InspectrProvider, useInspectr } from '../src/context/InspectrContext';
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

function HeaderTemplate({ theme, apiEndpoint, channel, channelCode, connectionStatus }) {
  const [endpoint, setEndpoint] = useState(apiEndpoint);
  const [selectedChannel, setSelectedChannel] = useState(channel);
  const [code, setCode] = useState(channelCode);
  const userInitiatedRegistrationRef = useRef(false);
  useEffect(() => {
    setEndpoint(apiEndpoint);
    setSelectedChannel(channel);
    setCode(channelCode);
  }, [apiEndpoint, channel, channelCode]);

  // Keep the visual specimen independent of service discovery and saved browser settings.
  return (
    <InspectrTheme theme={theme} className="min-h-[480px] bg-background p-4 text-foreground">
      <InspectrContext.Provider
        value={{
          apiEndpoint: endpoint,
          setApiEndpoint: setEndpoint,
          channel: selectedChannel,
          setChannel: setSelectedChannel,
          channelCode: code,
          setChannelCode: setCode,
          connectionStatus,
          client: { configure: () => {} },
          userInitiatedRegistrationRef,
          handleRegister: () => {},
          attemptReRegistration: () => {},
          resetReRegistration: () => {}
        }}
      >
        <div className="flex justify-end">
          <SettingsPanel placement="header" />
        </div>
      </InspectrContext.Provider>
    </InspectrTheme>
  );
}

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
