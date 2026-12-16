import { useId, useState } from 'react';
import { ChevronDown, Copy } from 'lucide-react';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible';
import { IconButton, copyText } from './patterns';
import { pretty } from '@/fixtures';

// Each section owns its disclosure state, so opening one never closes its siblings.
export function DetailSection({
  title,
  label = title,
  badge,
  copy,
  copyLabel,
  copyWhenClosed = false,
  defaultOpen = true,
  headingLevel = 2,
  regionLabel,
  children
}) {
  const [open, setOpen] = useState(defaultOpen);
  const heading = useId();
  const Heading = `h${headingLevel}`;
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="detail-section">
      <header className="detail-section-header">
        <Heading id={heading}>
          <CollapsibleTrigger aria-label={label}>
            <span>{title}</span>
            <ChevronDown aria-hidden="true" />
          </CollapsibleTrigger>
        </Heading>
        {badge}
        {copy !== undefined && (open || copyWhenClosed) && (
          <IconButton
            variant="ghost"
            label={copyLabel || 'Copy ' + label}
            icon={Copy}
            onClick={() => copyText(pretty(copy) || '', label + ' copied')}
          />
        )}
      </header>
      <CollapsibleContent
        forceMount
        hidden={!open}
        role="region"
        aria-labelledby={regionLabel ? undefined : heading}
        aria-label={regionLabel}
        className="detail-section-content"
      >
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
