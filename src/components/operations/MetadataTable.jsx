import React from 'react';
import { ProtocolBadge } from '../ui/operation-labels.jsx';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/table';
import { pretty } from '../ui/inspection-details.jsx';
import { guardLabel } from '../../utils/inspectrMetadata.js';

const valueText = (value) => (typeof value === 'object' ? pretty(value) : String(value ?? ''));

export default function MetadataTable({
  items,
  label,
  firstHeading,
  valueHeading = 'Value',
  renderValue,
  guard = false,
  highlight
}) {
  return (
    <Table aria-label={label} className="inspection-data-table">
      <TableHeader>
        <TableRow>
          <TableHead>{firstHeading}</TableHead>
          <TableHead>{valueHeading}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item, index) => {
          const { name, value } = item;
          return (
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
                {renderValue ? (
                  renderValue(value, item)
                ) : (
                  <code className="whitespace-pre-wrap break-words">{valueText(value)}</code>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
