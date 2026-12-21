import React from 'react';
import DatasetPicker from '../../analytics/DatasetPicker.jsx';

export default function DashboardDatasetPicker({ client, filters, ...props }) {
  const onPreview =
    client?.dashboards?.query && filters
      ? (option, signal) =>
          client.dashboards.query(
            option.source,
            filters,
            option.source.type === 'statistics.overview',
            signal,
            new Date().toISOString()
          )
      : undefined;
  return <DatasetPicker {...props} onPreview={onPreview} previewKey={JSON.stringify(filters)} />;
}
