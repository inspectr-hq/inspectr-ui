// src/components/mcp/StructuredBlock.jsx

import React from 'react';

import CopyButton from '../CopyButton.jsx';

const StructuredBlock = ({ data, title, copyText, children }) => {
  const textValue = copyText || JSON.stringify(data, null, 2);

  return (
    <div className="rounded-inspectr-small border border-slate-200 dark:border-dark-inspectr-border">
      {title ? (
        <div className="flex items-center justify-between border-b border-inspectr-border px-3 py-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-inspectr-content-subtle dark:text-dark-inspectr-content">
            {title}
          </div>
          <CopyButton textToCopy={textValue} showLabel={true} />
        </div>
      ) : (
        <div className="flex justify-end border-b border-inspectr-border px-3 py-2">
          <CopyButton textToCopy={textValue} showLabel={true} />
        </div>
      )}
      {children ? (
        <div className="max-h-100 overflow-auto px-3 py-2">{children}</div>
      ) : (
        <pre className="max-h-100 overflow-auto whitespace-pre-wrap px-3 py-2 text-xs text-inspectr-content dark:text-dark-inspectr-content">
          {textValue}
        </pre>
      )}
    </div>
  );
};

export default StructuredBlock;
