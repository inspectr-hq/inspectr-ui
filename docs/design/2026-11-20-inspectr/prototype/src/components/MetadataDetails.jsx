import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell
} from '@/components/ui/table';
import { DetailSection } from './DetailSection';
import { KeyValues } from './PayloadSections';
import { pretty } from '@/fixtures';
export function metadataRows(input) {
  return Array.isArray(input)
    ? input
    : Object.entries(input || {}).map(([name, value]) => ({ name, value }));
}
export function inspectrMetadata(op) {
  const data = op.meta?.inspectr || {};
  return { guard: metadataRows(data.guard), directives: metadataRows(data.directives) };
}
export function guardLabel(name) {
  return name === 'inspectr-auth-token'
    ? 'Guard Token'
    : name === 'inspectr-auth-key'
      ? 'Guard Key'
      : null;
}
function MetadataTable({ items, label, firstHeading, guard = false }) {
  return (
    <Table aria-label={label} className="detail-data-table metadata-data-table">
      <TableHeader>
        <TableRow>
          <TableHead>{firstHeading}</TableHead>
          <TableHead>Value</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map(({ name, value }, index) => (
          <TableRow key={name + index}>
            <TableCell>
              <div className="metadata-field-name">
                <code>{name}</code>
                {guard && guardLabel(name) && (
                  <Badge variant="authentication">{guardLabel(name)}</Badge>
                )}
              </div>
            </TableCell>
            <TableCell>
              <code>{typeof value === 'object' ? pretty(value) : String(value)}</code>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
export function MetadataDetails({ operation: op }) {
  const { guard, directives } = inspectrMetadata(op);
  return (
    <div className="rich-details metadata-details">
      {guard.length > 0 && (
        <DetailSection title={`Guard (${guard.length})`} copy={guard} copyLabel="Copy Guard fields">
          <MetadataTable items={guard} label="Guard fields" firstHeading="Guard field" guard />
        </DetailSection>
      )}
      {directives.length > 0 && (
        <DetailSection
          title={`Directives (${directives.length})`}
          copy={directives}
          copyLabel="Copy Inspectr directives"
        >
          <MetadataTable items={directives} label="Inspectr directives" firstHeading="Directive" />
        </DetailSection>
      )}
      <DetailSection title="Capture context" defaultOpen={false}>
        <KeyValues
          items={[
            { name: 'Operation ID', value: op.id },
            { name: 'Protocol', value: op.protocol.toUpperCase() },
            ...(op.meta?.trace?.trace_id
              ? [{ name: 'Trace ID', value: op.meta.trace.trace_id }]
              : [])
          ]}
          empty="No context captured."
        />
      </DetailSection>
    </div>
  );
}
