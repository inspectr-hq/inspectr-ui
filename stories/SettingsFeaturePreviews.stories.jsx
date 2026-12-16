import React from 'react';
import SettingsFeaturePreviews from '../src/components/settings/SettingsFeaturePreviews.jsx';
import InspectrContext from '../src/context/InspectrContext.jsx';
import { createNamespacedStorageAdapter } from '../src/utils/storageAdapter.js';
export default {
  title: 'Components/Settings/SettingsFeaturePreviews',
  component: SettingsFeaturePreviews
};
function Example({ future = false }) {
  const adapter = React.useMemo(() => {
    const storage = createNamespacedStorageAdapter(`storybook-previews-${future}`);
    if (future) storage.set('future', 'true');
    else storage.remove('future');
    return storage;
  }, [future]);
  return (
    <InspectrContext.Provider value={{ storageAdapter: adapter }}>
      <SettingsFeaturePreviews />
    </InspectrContext.Provider>
  );
}
export const Default = () => <Example />;
export const FutureFeatures = () => <Example future />;
