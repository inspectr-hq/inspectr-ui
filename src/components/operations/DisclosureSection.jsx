import React from 'react';
import { RiArrowDownSLine } from '@remixicon/react';

const ChevronIcon = ({ open }) => (
  <RiArrowDownSLine
    className={`size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 ${open ? 'rotate-0' : '-rotate-90'}`}
    aria-hidden="true"
  />
);

const DisclosureSection = ({
  label,
  count,
  status,
  open,
  onOpenChange,
  ariaLabel,
  toggleLabel = label.toLowerCase(),
  headerActions,
  sectionRef,
  children
}) => {
  const accessibleName = ariaLabel || label;
  const headerButtonClassName = `flex min-h-8 min-w-0 items-center bg-section-surface font-sans text-[13px] leading-5 font-semibold text-foreground transition-colors hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${headerActions ? 'flex-1 justify-start px-3 text-left' : 'w-full justify-between px-3 text-left'}`;

  const toggleButton = (showChevron) => (
    <button
      type="button"
      className={headerButtonClassName}
      aria-label={accessibleName}
      aria-expanded={open}
      onClick={() => onOpenChange(!open)}
    >
      <span className="inline-flex min-w-0 items-center gap-2">
        <span>{label}</span>
        {' '}
        {count !== undefined && count !== null ? (
          <span className="font-normal text-muted-foreground">({count})</span>
        ) : null}
        {' '}
        {status}
      </span>
      {showChevron ? <ChevronIcon open={open} /> : null}
    </button>
  );

  return (
    <div ref={sectionRef} className="border-b border-border last:border-b-0">
      <div className="flex min-h-8 items-center justify-between gap-2 bg-section-surface">
        {toggleButton(!headerActions)}
        {headerActions ? (
          <div className="flex min-w-0 items-center gap-2 pr-3">
            {headerActions}
            <button
              type="button"
              onClick={() => onOpenChange(!open)}
              className="inline-flex items-center justify-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`${open ? 'Collapse' : 'Expand'} ${toggleLabel}`}
              aria-expanded={open}
            >
              <ChevronIcon open={open} />
            </button>
          </div>
        ) : null}
      </div>
      {open ? <div className="border-t border-border">{children}</div> : null}
    </div>
  );
};

export default DisclosureSection;
