import React, { useEffect, useId, useState } from 'react';
import { RiArrowDownSLine } from '@remixicon/react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Tabs, TabsTrigger, TabsContent } from '../ui/tabs';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/table';
import {
  DetailSection,
  pretty,
  McpCopyButton,
  CodeSurface,
  McpCategoryBadge,
  McpOutputToolbar
} from './McpInspection.jsx';
import { McpToolDefinition } from './McpToolDefinition.jsx';
import McpToolCatalog from './McpToolCatalog.jsx';
import McpCatalogSearch from './McpCatalogSearch.jsx';
import McpContentItems from './McpContentItems.jsx';
import PayloadViewer from '../payload/PayloadViewer.jsx';
import { deriveMcpView } from '../../utils/mcp.js';
import './mcp-inspection.css';

const JSON_PREVIEW_CHAR_LIMIT = 520;
const JSON_PREVIEW_LINE_LIMIT = 8;

function parseStructuredValue(value) {
  if (value !== null && typeof value === 'object') return { parsed: value, raw: null };
  if (typeof value !== 'string' || !['{', '['].includes(value.trimStart()[0])) return null;

  try {
    const parsed = JSON.parse(value);
    return parsed !== null && typeof parsed === 'object' ? { parsed, raw: value } : null;
  } catch {
    return null;
  }
}

function argumentSummary(parsed) {
  const isArray = Array.isArray(parsed);
  const count = isArray ? parsed.length : Object.keys(parsed).length;
  const unit = isArray ? (count === 1 ? 'item' : 'items') : count === 1 ? 'property' : 'properties';
  return `${isArray ? 'Array' : 'Object'} · ${count} ${unit}`;
}

function McpArgumentValue({ name, value }) {
  const structured = parseStructuredValue(value);
  if (structured) return <StructuredArgumentValue name={name} value={value} data={structured} />;

  return (
    <div className="mcp-argument-scalar">
      <code>{value === null ? 'null' : String(value)}</code>
      <McpCopyButton value={value} label={`Copy ${name} value`} />
    </div>
  );
}

function StructuredArgumentValue({ name, value, data }) {
  const { parsed, raw } = data;
  const json = pretty(parsed);
  const lines = json.split('\n').length;
  const isLarge = json.length > JSON_PREVIEW_CHAR_LIMIT || lines > JSON_PREVIEW_LINE_LIMIT;
  const [expanded, setExpanded] = useState(!isLarge);
  const [rawView, setRawView] = useState(false);
  const regionId = useId();
  const editorHeight = `${Math.min(220, Math.max(64, lines * 20 + 24))}px`;

  useEffect(() => {
    setExpanded(!isLarge);
    setRawView(false);
  }, [name, value, isLarge]);

  return (
    <div className="mcp-argument-json">
      <div className="mcp-argument-json-toolbar">
        <div className="mcp-argument-json-meta">
          <Badge variant="secondary">JSON</Badge>
          <span>{argumentSummary(parsed)}</span>
        </div>
        <div className="mcp-argument-json-actions">
          {raw !== null && (
            <div
              className="mcp-argument-view-toggle"
              role="group"
              aria-label={`${name} value format`}
            >
              <Button
                type="button"
                size="sm"
                variant={rawView ? 'ghost' : 'secondary'}
                aria-pressed={!rawView}
                onClick={() => setRawView(false)}
              >
                JSON
              </Button>
              <Button
                type="button"
                size="sm"
                variant={rawView ? 'secondary' : 'ghost'}
                aria-pressed={rawView}
                onClick={() => setRawView(true)}
              >
                Raw
              </Button>
            </div>
          )}
          {isLarge && !rawView && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-expanded={expanded}
              aria-controls={regionId}
              aria-label={`${expanded ? 'Collapse' : 'Expand'} ${name} JSON`}
              onClick={() => setExpanded((open) => !open)}
            >
              {expanded ? 'Collapse' : 'Expand'}
              <RiArrowDownSLine aria-hidden="true" />
            </Button>
          )}
          <McpCopyButton value={value} label={`Copy ${name} value`} />
        </div>
      </div>
      <div id={regionId} role="region" aria-label={`${name} JSON value`}>
        {rawView ? (
          <pre className="mcp-argument-raw">{raw}</pre>
        ) : isLarge && !expanded ? (
          <div className="mcp-argument-json-preview">
            <code>{argumentSummary(parsed)}</code>
            <span>Expand to inspect the full value</span>
          </div>
        ) : (
          <PayloadViewer
            value={json}
            language="json"
            height={editorHeight}
            scopeKey={`mcp-argument-${name}`}
            options={{
              domReadOnly: true,
              folding: true,
              wordWrap: 'on',
              lineNumbersMinChars: 2,
              scrollBeyondLastLine: false
            }}
          />
        )}
      </div>
    </div>
  );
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
          <TableRow key={name} className="mcp-argument-row">
            <TableCell className="mcp-argument-name-cell">
              <code>{name}</code>
            </TableCell>
            <TableCell className="mcp-argument-value-cell">
              <McpArgumentValue name={name} value={value} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
export function McpCatalog({ items, kind }) {
  if (kind === 'tools') return <McpToolCatalog tools={items} />;
  return (
    <McpCatalogSearch key={kind} items={items} kind={kind}>
      {(filtered) => <CatalogItems items={filtered} kind={kind} />}
    </McpCatalogSearch>
  );
}

function CatalogItems({ items, kind }) {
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
          {catalogKind === 'tools' ? (
            <McpToolCatalog tools={catalog} />
          ) : (
            <McpCatalog items={catalog} kind={catalogKind} />
          )}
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
