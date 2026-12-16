// src/components/mcp/KeyValueList.jsx

import React from 'react';

const KeyValueList = ({ items = [] }) => {
  if (!items.length) return null;

  return (
    <div className="space-y-1 text-xs text-inspectr-content dark:text-dark-inspectr-content">
      {items.map((item, idx) => {
        if (!item) return null;
        const { label, value } = item;
        if (value === undefined || value === null || value === '') return null;
        return (
          <div key={`${label}-${idx}`} className="flex items-start gap-2">
            <span className="font-mono text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
              {label}
            </span>
            <span className="flex-1 break-words">
              {typeof value === 'string' ? value : JSON.stringify(value)}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default KeyValueList;
