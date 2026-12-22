import React, { useState } from 'react';
import { RiCloseLine, RiSearchLine } from '@remixicon/react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

export default function McpCatalogSearch({ items, kind, children }) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const singular = { tools: 'tool', resources: 'resource', prompts: 'prompt' }[kind];
  const filtered = query
    ? items.filter((item) =>
        [item.name, item.title, item.description, item.uri, item.mimeType].some(
          (value) => typeof value === 'string' && value.toLowerCase().includes(query)
        )
      )
    : items;

  return (
    <div className="mcp-searchable-catalog space-y-3 p-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="relative min-w-0 max-w-md flex-1 basis-40">
          <RiSearchLine
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            aria-label={`Search ${kind}`}
            placeholder={`Search ${kind}`}
            className="pl-8 pr-8"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute right-1 top-1/2 -translate-y-1/2"
              aria-label={`Clear ${singular} search`}
              onClick={() => setSearch('')}
            >
              <RiCloseLine aria-hidden="true" />
            </Button>
          )}
        </div>
        <span className="shrink-0 whitespace-nowrap text-xs text-muted-foreground" role="status">
          {filtered.length} of {items.length} {items.length === 1 ? singular : kind}
        </span>
      </div>
      {filtered.length ? (
        children(filtered)
      ) : (
        <p className="text-sm text-muted-foreground">
          {query ? `No ${kind} match your search.` : `No ${kind} were returned.`}
        </p>
      )}
    </div>
  );
}
