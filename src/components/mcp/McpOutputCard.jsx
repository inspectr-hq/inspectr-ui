// src/components/mcp/McpOutputCard.jsx

import React, { useState } from 'react';
import CollapsibleSection from './CollapsibleSection.jsx';

const McpOutputCard = ({ title = 'Output', children }) => {
  const [open, setOpen] = useState(true);

  return (
    <CollapsibleSection
      title={title}
      defaultOpen
      onToggle={setOpen}
      className="overflow-hidden rounded-md border border-emerald-200 bg-emerald-50/20 dark:border-emerald-900 dark:bg-emerald-950/15"
      headerClassName="bg-emerald-50 text-emerald-800 hover:bg-emerald-100/80 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/30"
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

export default McpOutputCard;
