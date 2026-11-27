// src/components/mcp/McpOutputCard.jsx

import React, { useState } from 'react';
import { Text } from '../ui/typography';
import CollapsibleSection from './CollapsibleSection.jsx';

const McpOutputCard = ({ title = 'Output', children }) => {
  const [open, setOpen] = useState(true);

  return (
    <CollapsibleSection
      title={title}
      defaultOpen
      onToggle={setOpen}
      className="rounded-inspectr-small border border-inspectr-border bg-white shadow-sm dark:border-dark-inspectr-border dark:bg-dark-inspectr-background-subtle"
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
