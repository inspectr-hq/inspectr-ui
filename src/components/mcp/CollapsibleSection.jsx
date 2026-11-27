// src/components/mcp/CollapsibleSection.jsx

import React, { useEffect, useId, useState } from 'react';
import { Text } from '../ui/typography';
import CopyButton from '../CopyButton.jsx';

const ChevronIcon = ({ open, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 20 20"
    fill="currentColor"
    className={`h-4 w-4 text-inspectr-content transition-transform dark:text-dark-inspectr-content ${open ? 'rotate-180' : 'rotate-0'} ${className}`}
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.084l3.71-3.854a.75.75 0 0 1 1.08 1.04l-4.25 4.417a.75.75 0 0 1-1.08 0L5.21 8.27a.75.75 0 0 1 .02-1.06z"
      clipRule="evenodd"
    />
  </svg>
);

const CollapsibleSection = ({
  title,
  children,
  defaultOpen = false,
  resetKey,
  contentClassName = '',
  headerClassName = '',
  headerRight,
  className = '',
  withBorderTop = true,
  onToggle,
  copyText,
  copyShowLabel = true
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  useEffect(() => {
    setOpen(defaultOpen);
  }, [resetKey, defaultOpen]);

  const toggle = () => {
    setOpen((prev) => {
      const next = !prev;
      onToggle?.(next);
      return next;
    });
  };

  return (
    <div
      className={`rounded-inspectr-small border border-slate-200 dark:border-dark-inspectr-border ${className}`}
    >
      <div className={`flex min-h-9 items-center gap-2 rounded-t-md px-3 ${headerClassName}`}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={toggle}
          className="flex min-w-0 flex-1 items-center gap-2 py-2 text-left font-sans text-caption font-semibold text-inherit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <Text className="truncate text-caption font-semibold tracking-normal text-inherit">
            {title}
          </Text>
          <ChevronIcon open={open} />
        </button>
        {headerRight}
        {copyText ? <CopyButton textToCopy={copyText} showLabel={copyShowLabel} /> : null}
      </div>
      {open ? (
        withBorderTop ? (
          <div id={contentId} className={`border-t border-border ${contentClassName}`}>
            {children}
          </div>
        ) : (
          <div id={contentId}>{children}</div>
        )
      ) : null}
    </div>
  );
};

export default CollapsibleSection;
