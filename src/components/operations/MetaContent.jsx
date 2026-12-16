import React, { useEffect, useRef, useState } from 'react';
import { ProtocolBadge } from '../ui/operation-labels.jsx';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/table';
import { DetailSection, pretty } from '../ui/inspection-details.jsx';
import { inspectrMetadata, guardLabel } from '../../utils/inspectrMetadata.js';
import { isMcpOperation, analyzeSseResponse } from '../../utils/mcp.js';

const valueText = (value) => (typeof value === 'object' ? pretty(value) : String(value ?? ''));

function MetadataTable({ items, label, firstHeading, guard = false, highlight }) {
  return (
    <Table aria-label={label} className="inspection-data-table">
      <TableHeader>
        <TableRow>
          <TableHead>{firstHeading}</TableHead>
          <TableHead>Value</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map(({ name, value }, index) => (
          <TableRow
            key={name + index}
            data-highlighted={Boolean(
              highlight && String(name).toLowerCase() === String(highlight).toLowerCase()
            )}
          >
            <TableCell>
              <div className="metadata-field-name">
                <code>{name}</code>
                {guard && guardLabel(name) && (
                  <ProtocolBadge kind="authentication">{guardLabel(name)}</ProtocolBadge>
                )}
              </div>
            </TableCell>
            <TableCell>
              <code>{valueText(value)}</code>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function captureContext(operation) {
  if (!operation) return [];
  const meta = operation.meta || {};
  const explicitProtocol = operation.protocol || meta.protocol;
  const protocol =
    explicitProtocol ||
    (isMcpOperation(operation)
      ? 'mcp'
      : analyzeSseResponse(operation).hasEvents
        ? 'sse'
        : meta.webhook || /webhook/i.test(operation.request?.path || '')
          ? 'webhook'
          : 'http');
  return [
    { name: 'Operation ID', value: operation.id || operation.operation_id },
    { name: 'Protocol', value: String(protocol).toUpperCase() },
    { name: 'Trace ID', value: meta.trace?.trace_id }
  ].filter(({ value }) => value != null && value !== '');
}

function MetadataDetails({ operation }) {
  const { guard, directives } = inspectrMetadata(operation);
  const context = captureContext(operation);
  const [guardOpen, setGuardOpen] = useState(true);
  const [highlight, setHighlight] = useState(null);
  const guardRef = useRef(null);
  const highlightTimer = useRef();

  useEffect(() => {
    const open = (event) => {
      setGuardOpen(true);
      const name = event?.detail?.name;
      setHighlight(name || null);
      clearTimeout(highlightTimer.current);
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      guardRef.current?.scrollIntoView?.({
        behavior: reduceMotion ? 'instant' : 'smooth',
        block: 'nearest'
      });
      if (name) highlightTimer.current = setTimeout(() => setHighlight(null), 1600);
    };
    window.addEventListener('inspectr:openMetaGuard', open);
    return () => {
      window.removeEventListener('inspectr:openMetaGuard', open);
      clearTimeout(highlightTimer.current);
    };
  }, []);

  return (
    <div className="inspection-details metadata-details">
      {guard.length > 0 && (
        <DetailSection
          title="Guard"
          count={guard.length}
          copy={guard}
          copyLabel="Copy Guard fields"
          open={guardOpen}
          onOpenChange={setGuardOpen}
          sectionRef={guardRef}
        >
          <MetadataTable
            items={guard}
            label="Guard fields"
            firstHeading="Guard field"
            guard
            highlight={highlight}
          />
        </DetailSection>
      )}
      {directives.length > 0 && (
        <DetailSection
          title="Directives"
          count={directives.length}
          copy={directives}
          copyLabel="Copy Inspectr directives"
        >
          <MetadataTable items={directives} label="Inspectr directives" firstHeading="Directive" />
        </DetailSection>
      )}
      {!guard.length && !directives.length && (
        <p className="inspection-empty">No Inspectr metadata</p>
      )}
      {context.length > 0 && (
        <DetailSection title="Capture context" defaultOpen={false}>
          <dl className="metadata-context">
            {context.map(({ name, value }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </DetailSection>
      )}
    </div>
  );
}

export default function MetaContent({ operation }) {
  return <MetadataDetails key={operation?.id || operation?.operation_id} operation={operation} />;
}
