import React, { useEffect, useMemo, useState } from 'react';
import DialogMockLaunch from '../src/components/settings/DialogMockLaunch.jsx';
import InspectrContext from '../src/context/InspectrContext.jsx';
export default { title: 'Components/Dialogs/DialogMockLaunch', component: DialogMockLaunch };
function Example({ mode = 'mock', fail = false }) {
  const [ready, setReady] = useState(false);
  const client = useMemo(
    () => ({
      service: { getHealth: async () => ({ mode }) },
      mock: {
        launch: async () => {
          if (fail) throw new Error('Mock launch failed. Check the specification URL.');
        }
      }
    }),
    [mode, fail]
  );
  useEffect(() => {
    const previous = window.location.href;
    const url = new URL(previous);
    url.searchParams.set('openapi', 'https://example.com/openapi.yaml');
    window.history.replaceState(null, '', url);
    setReady(true);
    return () => window.history.replaceState(null, '', previous);
  }, []);
  return (
    <InspectrContext.Provider value={{ client, setToast: () => {} }}>
      {ready && <DialogMockLaunch />}
    </InspectrContext.Provider>
  );
}
export const Default = () => <Example />;
export const ProxyMode = () => <Example mode="proxy" />;
export const LaunchFailure = () => <Example fail />;
