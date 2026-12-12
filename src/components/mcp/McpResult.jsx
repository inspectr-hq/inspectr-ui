import React, { useState } from 'react';
import { Badge } from '../ui/badge';
import { Tabs, TabsTrigger, TabsContent } from '../ui/tabs';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/table';
import {
  DetailSection,
  pretty,
  CodeSurface,
  McpCategoryBadge,
  McpOutputToolbar
} from './McpInspection.jsx';
import { McpToolDefinition } from './McpToolDefinition.jsx';
import McpContentItems from './McpContentItems.jsx';
import { deriveMcpView } from '../../utils/mcp.js';
import './mcp-inspection.css';

function valueText(value) {
  return typeof value === 'object' ? pretty(value) : String(value);
}
export function McpArguments({ args = {}, label = 'MCP arguments' }) {
  const entries = Object.entries(args);
  if (!entries.length) return <p className="mcp-detail-empty">No arguments were supplied.</p>;
  return (
    <Table aria-label={label} className="inspection-data-table">
      <TableHeader>
        <TableRow>
          <TableHead>Argument</TableHead>
          <TableHead>Value</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map(([name, value]) => (
          <TableRow key={name}>
            <TableCell>
              <code>{name}</code>
            </TableCell>
            <TableCell>
              <code>{valueText(value)}</code>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
export function McpCatalog({ items, kind }) {
  return (
    <div className="mcp-catalog">
      {items.map((item, index) =>
        kind === 'tools' ? (
          <McpToolDefinition key={item.name || index} tool={item} />
        ) : (
          <article key={item.name || item.uri || index}>
            <div className="mcp-catalog-heading">
              <h3>{item.title || item.name || item.uri}</h3>
              <McpCategoryBadge category={kind}>
                {kind === 'resources' ? 'Resource' : 'Prompt'}
              </McpCategoryBadge>
              {item.mimeType && <Badge variant="secondary">{item.mimeType}</Badge>}
            </div>
            {item.title && item.name && <code className="mcp-detail-muted">{item.name}</code>}
            {item.description && <p>{item.description}</p>}
            {item.uri && <code>{item.uri}</code>}
            {item.size != null && (
              <Badge variant="secondary">{(item.size / 1024).toFixed(1)} KB</Badge>
            )}
            {kind === 'prompts' && item.arguments?.length > 0 && (
              <McpArguments
                label={item.name + ' arguments'}
                args={Object.fromEntries(
                  item.arguments.map((arg) => [
                    arg.name,
                    (arg.required ? 'Required. ' : '') + (arg.description || '')
                  ])
                )}
              />
            )}
            {(item.annotations || item._meta || item.metadata) && (
              <DetailSection headingLevel={4} title="Metadata" defaultOpen={false}>
                <CodeSurface
                  value={{ annotations: item.annotations, metadata: item._meta || item.metadata }}
                />
              </DetailSection>
            )}
          </article>
        )
      )}
    </div>
  );
}
export function McpResult({ response, method, eventFrames }) {
  const result = response?.result;
  const derived = deriveMcpView(method, response, { eventFrames: eventFrames });
  const structured = result?.structuredContent;
  const items = Array.isArray(derived.content) ? derived.content : [];
  const catalogKind = ['tools', 'prompts', 'resources'].find((kind) => method === kind + '/list');
  const catalog = catalogKind && Array.isArray(derived[catalogKind]) ? derived[catalogKind] : null;
  const hasStructured = structured !== undefined;
  const initialView = catalog
    ? 'catalog'
    : hasStructured
      ? 'structured'
      : items.length
        ? 'content'
        : 'raw';
  const [selectedView, setView] = useState(null);
  const availableViews = [
    'raw',
    ...(catalog ? ['catalog'] : []),
    ...(hasStructured ? ['structured'] : []),
    ...(items.length ? ['content'] : [])
  ];
  const view = availableViews.includes(selectedView) ? selectedView : initialView;
  const output =
    view === 'structured'
      ? structured
      : view === 'content'
        ? items
        : view === 'catalog'
          ? catalog
          : response;
  return (
    <Tabs value={view} onValueChange={setView} className="mcp-output-tabs">
      <McpOutputToolbar
        value={output}
        label={
          {
            structured: 'Structured content',
            content: 'Content items',
            raw: 'Raw content',
            catalog: catalogKind || 'Catalog'
          }[view]
        }
      >
        {catalog && (
          <TabsTrigger value="catalog">
            {catalogKind[0].toUpperCase() + catalogKind.slice(1)} ({catalog.length})
          </TabsTrigger>
        )}
        {hasStructured && <TabsTrigger value="structured">Structured content</TabsTrigger>}
        {items.length > 0 && <TabsTrigger value="content">Content items</TabsTrigger>}
        <TabsTrigger value="raw">Raw content</TabsTrigger>
      </McpOutputToolbar>
      {catalog && (
        <TabsContent value="catalog">
          <McpCatalog items={catalog} kind={catalogKind} />
        </TabsContent>
      )}
      {hasStructured && (
        <TabsContent value="structured">
          <CodeSurface value={structured} />
        </TabsContent>
      )}
      {items.length > 0 && (
        <TabsContent value="content">
          <div className="mcp-content-items">
            <McpContentItems items={items} />
          </div>
        </TabsContent>
      )}
      <TabsContent value="raw">
        {response == null ? (
          <p className="mcp-detail-empty">No MCP output was captured.</p>
        ) : (
          <CodeSurface value={response} />
        )}
      </TabsContent>
    </Tabs>
  );
}
