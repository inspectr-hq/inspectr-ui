import React, { useId, useRef, useState, useEffect } from 'react';
import { RiArrowDownSLine, RiFileCopyLine, RiCheckLine } from '@remixicon/react';
import { Button } from './button';
import '../../styles/inspection-details.css';

export const pretty = (value) =>
  typeof value === 'string' ? value : (JSON.stringify(value, null, 2) ?? '');

export function InspectionCopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    setCopied(false);
    setFailed(false);
  }, [value]);
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="inspection-copy-button"
        aria-label={label}
        title={label}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(pretty(value));
            setCopied(true);
            setFailed(false);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(false), 2000);
          } catch {
            setFailed(true);
          }
        }}
      >
        {copied ? <RiCheckLine /> : <RiFileCopyLine />}
      </Button>
      <span role="status" className="sr-only">
        {failed ? 'Copy failed. Try again.' : copied ? 'Copied' : ''}
      </span>
    </>
  );
}

// Independent, mounted disclosures preserve tab and editor state while inspecting.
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
  children,
  open: controlledOpen,
  onOpenChange,
  sectionRef
}) {
  const id = useId();
  const [internalOpen, setOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  const Heading = `h${headingLevel}`;
  return (
    <section ref={sectionRef} className="inspection-detail-section">
      <div className="inspection-detail-section-header">
        <Heading>
          <button
            type="button"
            id={`${id}-trigger`}
            data-slot="collapsible-trigger"
            data-state={open ? 'open' : 'closed'}
            aria-label={label}
            aria-expanded={open}
            aria-controls={`${id}-content`}
            onClick={() => {
              if (controlledOpen == null) setOpen(!open);
              onOpenChange?.(!open);
            }}
          >
            {title}
            <RiArrowDownSLine aria-hidden="true" />
          </button>
        </Heading>
        {badge}
        {copy !== undefined && (open || copyWhenClosed) && (
          <InspectionCopyButton value={copy} label={copyLabel || `Copy ${title}`} />
        )}
      </div>
      <div
        id={`${id}-content`}
        role="region"
        aria-label={regionLabel}
        aria-labelledby={regionLabel ? undefined : `${id}-trigger`}
        hidden={!open}
        className="inspection-detail-section-content"
      >
        {children}
      </div>
    </section>
  );
}
