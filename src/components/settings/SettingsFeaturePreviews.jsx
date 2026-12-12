// src/components/settings/SettingsFeaturePreviews.jsx
import React from 'react';
import { Switch } from '../ui/switch';
import useFeaturePreview from '../../hooks/useFeaturePreview.jsx';
import useInspectrStorage from '../../hooks/useInspectrStorage.jsx';
import { SettingsSection } from './SettingsSection.jsx';

const PREVIEWS = [
  {
    slug: 'feat_export_openapi',
    title: 'Export as OpenAPI Document',
    description:
      'Export your API operations as an OpenAPI document. This document can be used as a starting point for building a custom OpenAPI document.',
    image: 'https://inspectr.dev/preview/export-openapi.png'
  },
  {
    slug: 'feat_export_postman',
    title: 'Export as Postman Collection',
    description:
      'Export your API operations as a Postman collection. The Postman collection contains all requests based on the Inspectr Operations history.',
    image: 'https://inspectr.dev/preview/export-postman.png'
  }
  // {
  //   slug: 'feat_export_mcp_server',
  //   title: 'MCP Server',
  //   description:
  //     "Enable Inspectr's MCP Server to expose operations and data via the Model Context Protocol for compatible AI Agents like Claude, ChatGPT, and more.",
  //   image: undefined
  // }
];

const FUTURE_FEATURES = [
  {
    slug: 'feat_connectors',
    title: 'Inspectr Connectors',
    description: 'Forward Inspectr events to other services by configuring outbound connectors.',
    image: undefined,
    defaultEnabled: false,
    removeWhenFalse: true
  },
  // {
  //   slug: 'feat_rules_ui',
  //   title: 'Rules',
  //   description: 'Toggle access to the Rules engine.',
  //   image: undefined,
  //   defaultEnabled: false,
  //   removeWhenFalse: true
  // },
  {
    slug: 'feat_insights_display',
    title: 'Insights Display',
    description:
      'Show the insights explorer navigation with Endpoint, List, Table, and Timeline modes.',
    image: undefined,
    defaultEnabled: false,
    removeWhenFalse: true
  }
  // {
  //   slug: 'feat_statistics_compare',
  //   title: 'Statistics Compare Mode',
  //   description: 'Enable the Compare tab and navigation within Inspectr statistics.',
  //   image: undefined,
  //   defaultEnabled: false,
  //   removeWhenFalse: true
  // }
];

function FeaturePreview({ feature }) {
  const [enabled, setEnabled] = useFeaturePreview(
    feature.slug,
    feature.defaultEnabled,
    feature.removeWhenFalse
  );
  return (
    <div className="settings-feature">
      <div>
        <h3>{feature.title}</h3>
        <p>{feature.description}</p>
      </div>
      {feature.image && (
        <img
          src={feature.image}
          alt={`${feature.title} preview`}
          width={96}
          height={48}
          loading="lazy"
        />
      )}
      <div className="settings-toggle">
        <Switch aria-label={feature.title} checked={enabled} onCheckedChange={setEnabled} />
        <span>{enabled ? 'Enabled' : 'Disabled'}</span>
      </div>
    </div>
  );
}
export default function SettingsFeaturePreviews() {
  const [futureFlag] = useInspectrStorage('future', 'false');
  const features = futureFlag === 'true' ? [...PREVIEWS, ...FUTURE_FEATURES] : PREVIEWS;
  return (
    <SettingsSection
      title="Feature Previews"
      description="Enable or disable experimental features."
    >
      <div className="settings-features">
        {features.map((feature) => (
          <FeaturePreview key={feature.slug} feature={feature} />
        ))}
      </div>
    </SettingsSection>
  );
}
