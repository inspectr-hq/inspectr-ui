// src/components/SettingsApp.jsx
import React, { useEffect, useState } from 'react';
import SettingsApiEndpoint from './settings/SettingsApiEndpoint.jsx';
import SettingsInspectr from './settings/SettingsInspectr.jsx';
import SettingsMock from './settings/SettingsMock.jsx';
import SettingsGuard from './settings/SettingsGuard.jsx';
import SettingsFeaturePreviews from './settings/SettingsFeaturePreviews.jsx';
import SettingsMcpInfo from './settings/SettingsMcpInfo.jsx';
import SettingsExpose from './settings/SettingsExpose.jsx';
import SettingsConnector from './settings/SettingsConnector.jsx';
import { parseHash } from '../hooks/useHashRouter.jsx';
import useFeaturePreview from '../hooks/useFeaturePreview.jsx';
import '../styles/settings.css';

const navItems = [
  { slug: 'general', label: 'General' },
  { slug: 'mock', label: 'Mock' },
  { slug: 'guard', label: 'Authentication Guard' },
  { slug: 'connectors', label: 'Connectors' },
  { slug: 'expose', label: 'Expose' },
  { slug: 'mcp-server', label: 'MCP Server' },
  { slug: 'previews', label: 'Feature Previews' }
];

const getCurrent = () => {
  const { slug, operationId } = parseHash();
  return slug === 'settings' && navItems.some((item) => item.slug === operationId)
    ? operationId
    : 'general';
};

export default function SettingsApp() {
  const [current, setCurrent] = useState(getCurrent);
  const [connectorsFeatureEnabled] = useFeaturePreview('feat_connectors');

  useEffect(() => {
    const onHashChange = () => setCurrent(getCurrent());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (current === 'connectors' && !connectorsFeatureEnabled) {
      window.history.replaceState(null, '', '#settings/general');
      setCurrent('general');
    }
  }, [connectorsFeatureEnabled, current]);

  const navigate = (slug) => {
    window.history.pushState(null, '', `#settings/${slug}`);
    setCurrent(slug);
  };

  const items = connectorsFeatureEnabled
    ? navItems
    : navItems.filter((item) => item.slug !== 'connectors');

  return (
    <div className="settings-shell">
      <aside className="settings-navigation">
        <h1>Settings</h1>
        <nav aria-label="Settings">
          {items.map((item) => (
            <button
              key={item.slug}
              onClick={() => navigate(item.slug)}
              type="button"
              aria-current={current === item.slug ? 'page' : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>
      <div className="settings-content">
        {current === 'general' && (
          <>
            <SettingsApiEndpoint />
            <SettingsInspectr />
          </>
        )}
        {current === 'connectors' && connectorsFeatureEnabled && <SettingsConnector />}
        {current === 'mock' && <SettingsMock />}
        {current === 'guard' && <SettingsGuard />}
        {current === 'expose' && <SettingsExpose />}
        {current === 'mcp-server' && <SettingsMcpInfo />}
        {current === 'previews' && <SettingsFeaturePreviews />}
      </div>
    </div>
  );
}
