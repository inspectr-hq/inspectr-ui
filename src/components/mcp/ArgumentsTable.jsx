// src/components/mcp/ArgumentsTable.jsx

import React from 'react';
import { Text } from '../ui/typography';

const ArgumentsTable = ({ args }) => {
  const entries = Object.entries(args || {});
  if (!entries.length)
    return (
      <Text className="text-sm text-inspectr-content-subtle dark:text-dark-inspectr-content">
        No arguments provided.
      </Text>
    );
  return (
    <div className="space-y-1">
      {entries.map(([key, value]) => (
        <div
          key={key}
          className="flex items-start gap-2 rounded-inspectr-small bg-inspectr-background-subtle px-2 py-1 text-xs dark:bg-dark-inspectr-background-subtle"
        >
          <span className="font-mono text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
            {key}
          </span>
          <span className="flex-1 text-inspectr-content dark:text-dark-inspectr-content">
            {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
          </span>
        </div>
      ))}
    </div>
  );
};

export default ArgumentsTable;
