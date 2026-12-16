import React, { useId, useState } from 'react';
import { RiArrowDownSLine } from '@remixicon/react';
import { cn } from '../../lib/utils';

export function InspectionGroup({ className, children, ...props }) {
  return (
    <div className={cn('overflow-hidden rounded-md border border-border', className)} {...props}>
      {children}
    </div>
  );
}

// Each section owns its expansion. Keeping content mounted retains viewer state.
export function InspectionSection({
  title,
  count,
  actions,
  children,
  defaultOpen = true,
  open: controlledOpen,
  onOpenChange,
  className
}) {
  const id = useId();
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  return (
    <section className={cn('border-b border-border last:border-b-0', className)}>
      <div className="flex min-h-section items-center gap-2 bg-section-surface pr-2">
        <button
          type="button"
          className="flex min-h-section min-w-0 flex-1 items-center gap-2 px-3 text-left font-sans text-ui font-semibold text-foreground outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          id={`${id}-trigger`}
          aria-expanded={open}
          aria-controls={`${id}-content`}
          onClick={() => {
            if (controlledOpen == null) setInternalOpen(!open);
            onOpenChange?.(!open);
          }}
        >
          <span className="truncate">{title}</span>
          {count != null && <span className="font-normal text-muted-foreground">{count}</span>}
          <RiArrowDownSLine
            className={cn('ml-auto size-4 shrink-0 text-muted-foreground', open && 'rotate-180')}
            aria-hidden="true"
          />
        </button>
        {actions}
      </div>
      <div
        id={`${id}-content`}
        role="region"
        aria-labelledby={`${id}-trigger`}
        hidden={!open}
        className="border-t border-border bg-background"
      >
        {children}
      </div>
    </section>
  );
}
