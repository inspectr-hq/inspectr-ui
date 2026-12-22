import React from 'react';
import McpCatalogSearch from './McpCatalogSearch.jsx';
import { McpToolDefinition } from './McpToolDefinition.jsx';

export default function McpToolCatalog({ tools }) {
  return (
    <McpCatalogSearch items={tools} kind="tools">
      {(filtered) => (
        <div className="mcp-catalog">
          {filtered.map((tool, index) => (
            <McpToolDefinition key={tool.name || index} tool={tool} />
          ))}
        </div>
      )}
    </McpCatalogSearch>
  );
}
