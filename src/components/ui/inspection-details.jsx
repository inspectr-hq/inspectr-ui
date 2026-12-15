import React, { useId, useRef, useState, useEffect } from 'react';
import { RiArrowDownSLine, RiCheckLine } from '@remixicon/react';
import { Button } from './button';
import '../../styles/inspection-details.css';

const CopyIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);

export const pretty = (value) =>
  typeof value === 'string' ? value : (JSON.stringify(value, null, 2) ?? '');

export function InspectionCopyButton({
  value,
  label,
  variant = 'ghost',
  size = 'icon-sm',
  className = 'inspection-copy-button'
}) {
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
        variant={variant}
        size={size}
        className={className}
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
        {copied ? <RiCheckLine aria-hidden="true" /> : <CopyIcon />}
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
  count,
  label = count == null ? title : `${title} (${count})`,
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
            <span>{title}</span>
            {count != null && <span className="font-normal text-muted-foreground">({count})</span>}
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
