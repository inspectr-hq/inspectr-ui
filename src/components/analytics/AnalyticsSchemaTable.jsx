import React from 'react';
import MetadataTable from '../operations/MetadataTable.jsx';
import FieldTypeBadge from './FieldTypeBadge.jsx';

export default function AnalyticsSchemaTable({ fields, label = 'Schema fields' }) {
  if (!fields?.length) {
    return <p className="text-sm text-muted-foreground">No fields available.</p>;
  }
  return (
    <div className="inspection-details metadata-details">
      <MetadataTable
        label={label}
        firstHeading="Field"
        valueHeading="Type"
        items={fields.map((field) => ({ name: field.name, value: field.type, unit: field.unit }))}
        renderValue={(type, field) => (
          <span className="flex flex-wrap items-center gap-2">
            <FieldTypeBadge type={type} />
            {field.unit && <span className="text-xs text-muted-foreground">{field.unit}</span>}
          </span>
        )}
      />
    </div>
  );
}
