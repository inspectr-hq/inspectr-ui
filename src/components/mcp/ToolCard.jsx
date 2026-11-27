// src/components/mcp/ToolCard.jsx

import React from 'react';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { Text } from '../ui/typography';
import { summarizeSchema } from '../../utils/mcp.js';
import CollapsibleSection from './CollapsibleSection.jsx';

const renderBadge = (condition, label, color = 'slate') =>
  condition ? (
    <Badge tone={color} size="xs">
      {label}
    </Badge>
  ) : null;

const JsonPre = ({ value }) => (
  <pre className="overflow-auto whitespace-pre-wrap px-3 py-2 text-xs text-inspectr-content dark:text-dark-inspectr-content">
    {value}
  </pre>
);

const formatConstraintValue = (value) => {
  if (Array.isArray(value)) return value.map((item) => String(item)).join(', ');
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
};

const summarizeConstraints = (schema) => {
  if (!schema || typeof schema !== 'object') return [];

  const constraints = [];
  if (Array.isArray(schema.enum)) constraints.push(`enum: ${formatConstraintValue(schema.enum)}`);
  if (schema.format) constraints.push(`format: ${schema.format}`);
  if (schema.default !== undefined) {
    constraints.push(`default: ${formatConstraintValue(schema.default)}`);
  }
  if (schema.minimum !== undefined) constraints.push(`min: ${schema.minimum}`);
  if (schema.maximum !== undefined) constraints.push(`max: ${schema.maximum}`);
  if (schema.minLength !== undefined) constraints.push(`minLength: ${schema.minLength}`);
  if (schema.maxLength !== undefined) constraints.push(`maxLength: ${schema.maxLength}`);
  if (schema.pattern) constraints.push(`pattern: ${schema.pattern}`);
  return constraints;
};

const ToolCard = ({ tool }) => {
  const { total, required } = summarizeSchema(tool.inputSchema);
  const outputSummary = summarizeSchema(tool.outputSchema);
  const props = Object.entries(tool.inputSchema?.properties || {});
  const requiredList = new Set(tool.inputSchema?.required || []);
  const hasOutputSchema = Boolean(tool.outputSchema && typeof tool.outputSchema === 'object');
  const outputSchemaText = hasOutputSchema ? JSON.stringify(tool.outputSchema, null, 2) : '';
  const metadata = tool._meta || tool.metadata;
  const hasMetadata = Boolean(metadata && typeof metadata === 'object');
  const metadataText = hasMetadata ? JSON.stringify(metadata, null, 2) : '';

  return (
    <Card className="flex flex-col gap-2 rounded-inspectr-small border border-inspectr-border p-3 shadow-xs dark:border-dark-inspectr-border">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <Text className="text-sm font-semibold text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
              {tool.title || tool.annotations?.title || tool.name}
            </Text>
            {tool.name ? (
              <Text className="font-mono text-xs text-inspectr-content-subtle dark:text-dark-inspectr-content">
                {tool.name}
              </Text>
            ) : null}
          </div>
          {tool.description ? (
            <Text className="mt-0.5 text-xs text-inspectr-content-subtle dark:text-dark-inspectr-content">
              {tool.description}
            </Text>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-1 text-[11px]">
          {renderBadge(tool.annotations?.readOnlyHint, 'Read-only', 'blue')}
          {renderBadge(
            tool.annotations?.destructiveHint && !tool.annotations?.readOnlyHint,
            'Destructive',
            'rose'
          )}
          {renderBadge(tool.annotations?.idempotentHint, 'Idempotent', 'emerald')}
          {renderBadge(tool.annotations?.openWorldHint, 'Open world', 'amber')}
          {total ? (
            <Badge tone="slate" size="xs">
              {total} params{required ? ` (${required} required)` : ''}
            </Badge>
          ) : (
            <Badge tone="slate" size="xs">
              No params
            </Badge>
          )}
        </div>
      </div>

      {props.length ? (
        <div className="flex flex-col gap-1">
          {props.map(([name, schema]) => {
            const constraints = summarizeConstraints(schema);
            return (
              <div
                key={name}
                className={`grid gap-2 rounded-inspectr-small bg-inspectr-background-subtle px-2 py-1 text-xs dark:bg-dark-inspectr-background-subtle ${
                  requiredList.has(name)
                    ? 'sm:grid-cols-[220px_72px_minmax(0,1fr)_96px]'
                    : 'sm:grid-cols-[220px_72px_minmax(0,1fr)]'
                }`}
              >
                <div className="min-w-0 font-mono text-xs text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                  {name}
                </div>
                <div className="text-xs text-inspectr-content dark:text-dark-inspectr-content">
                  {schema?.type ? `${schema.type}` : 'any'}
                </div>
                <div className="min-w-0 text-xs text-inspectr-content dark:text-dark-inspectr-content">
                  {schema?.description || ''}
                  {constraints.length ? (
                    <div className="mt-0.5 font-mono text-[11px] text-inspectr-content-subtle dark:text-dark-inspectr-content">
                      {constraints.join(' · ')}
                    </div>
                  ) : null}
                </div>
                {requiredList.has(name) ? (
                  <div className="flex items-start justify-start text-xs sm:justify-end">
                    <Badge tone="rose" size="xs">
                      required
                    </Badge>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {hasOutputSchema ? (
        <CollapsibleSection
          title="Output schema"
          defaultOpen={false}
          copyText={outputSchemaText}
          copyShowLabel={false}
          className="bg-white dark:bg-dark-inspectr-background"
          contentClassName="p-0"
          headerRight={
            outputSummary.total ? (
              <Badge tone="slate" size="xs">
                {outputSummary.total} fields
                {outputSummary.required ? ` (${outputSummary.required} required)` : ''}
              </Badge>
            ) : null
          }
        >
          <JsonPre value={outputSchemaText} />
        </CollapsibleSection>
      ) : null}

      {hasMetadata ? (
        <CollapsibleSection
          title="Metadata"
          defaultOpen={false}
          copyText={metadataText}
          copyShowLabel={false}
          className="bg-white dark:bg-dark-inspectr-background"
          contentClassName="p-0"
          headerRight={
            <Badge tone="slate" size="xs">
              {Object.keys(metadata).length} keys
            </Badge>
          }
        >
          <JsonPre value={metadataText} />
        </CollapsibleSection>
      ) : null}
    </Card>
  );
};

export default ToolCard;
