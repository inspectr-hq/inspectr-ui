import React, { useState } from 'react';
import { RiCloseLine, RiSearchLine } from '@remixicon/react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { McpToolDefinition } from './McpToolDefinition.jsx';

export default function McpToolCatalog({ tools }) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const filtered = query
    ? tools.filter((tool) =>
        [tool.name, tool.title, tool.description].some((value) =>
          typeof value === 'string' && value.toLowerCase().includes(query)
        )
      )
    : tools;

  return (
    <div className="mcp-tool-catalog space-y-3 p-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="relative min-w-0 max-w-md flex-1 basis-40">
          <RiSearchLine className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            aria-label="Search tools"
            placeholder="Search tools"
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
              aria-label="Clear tool search"
              onClick={() => setSearch('')}
            >
              <RiCloseLine aria-hidden="true" />
            </Button>
          )}
        </div>
        <span className="shrink-0 whitespace-nowrap text-xs text-muted-foreground" role="status">
          {filtered.length} of {tools.length} {tools.length === 1 ? 'tool' : 'tools'}
        </span>
      </div>
      {filtered.length ? (
        <div className="mcp-catalog">
          {filtered.map((tool, index) => <McpToolDefinition key={tool.name || index} tool={tool} />)}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {query ? 'No tools match your search.' : 'No tools were returned.'}
        </p>
      )}
    </div>
  );
}
