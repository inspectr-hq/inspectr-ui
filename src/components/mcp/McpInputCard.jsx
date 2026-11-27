// src/components/mcp/McpInputCard.jsx

import React, { useState } from 'react';
import CollapsibleSection from './CollapsibleSection.jsx';

const McpInputCard = ({ title = 'Input', validation, children }) => {
  const [open, setOpen] = useState(true);

  return (
    <CollapsibleSection
      title={title}
      defaultOpen
      onToggle={setOpen}
      headerRight={
        validation && (validation.missing?.length || validation.extra?.length) ? (
          <div className="text-[11px] text-amber-700 dark:text-amber-200">
            {validation.missing?.length ? (
              <span className="mr-2">Missing: {validation.missing.join(', ')}</span>
            ) : null}
            {validation.extra?.length ? <span>Extra: {validation.extra.join(', ')}</span> : null}
          </div>
        ) : null
      }
      className="overflow-hidden rounded-md border border-blue-200 bg-blue-50/30 dark:border-blue-900 dark:bg-blue-950/20"
      headerClassName="bg-blue-50 text-blue-800 hover:bg-blue-100/80 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-900/30"
      withBorderTop={false}
    >
      {open ? (
        <div className="space-y-2 px-3 pt-0 pb-3">
          {/*<Text className="text-xs font-semibold uppercase tracking-wide text-inspectr-content-subtle dark:text-dark-inspectr-content">*/}
          {/*  {title}*/}
          {/*</Text>*/}
          {children}
        </div>
      ) : null}
    </CollapsibleSection>
  );
};

export default McpInputCard;
