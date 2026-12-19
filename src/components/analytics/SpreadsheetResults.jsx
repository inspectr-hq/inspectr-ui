import React, { useState } from 'react';
import { RiArrowDownLine, RiArrowUpLine, RiArrowUpDownLine } from '@remixicon/react';
import FieldTypeBadge from './FieldTypeBadge.jsx';

export default function SpreadsheetResults({ result, offset = 0 }) {
  const [sort, setSort] = useState(null);
  if (!result) return null;
  const fields = result.fields || [];
  const rows = (result.rows || []).map((values, index) => ({ values, index }));
  const column = sort ? fields.findIndex((field) => field.name === sort.name) : -1;
  if (column >= 0) {
    rows.sort((a, b) => {
      const left = a.values[column];
      const right = b.values[column];
      const comparison =
        typeof left === 'number' && typeof right === 'number'
          ? left - right
          : String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true });
      return (sort.direction === 'asc' ? comparison : -comparison) || a.index - b.index;
    });
  }
  return (
    <div className="overflow-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-left text-sm" aria-label="Result spreadsheet">
        <thead className="bg-muted/60">
          <tr>
            <th scope="col" className="w-12 border-r border-border px-3 py-2 text-muted-foreground">
              #
            </th>
            {fields.map((field) => {
              const active = sort?.name === field.name;
              const Icon = active
                ? sort.direction === 'asc'
                  ? RiArrowUpLine
                  : RiArrowDownLine
                : RiArrowUpDownLine;
              return (
                <th
                  key={field.name}
                  scope="col"
                  aria-sort={
                    active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'
                  }
                  className="border-r border-border px-3 py-2 font-medium"
                >
                  <button
                    type="button"
                    className="flex items-center gap-2 whitespace-nowrap rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    title="Sort displayed rows"
                    onClick={() =>
                      setSort({
                        name: field.name,
                        direction: active && sort.direction === 'asc' ? 'desc' : 'asc'
                      })
                    }
                  >
                    {field.name}
                    <FieldTypeBadge type={field.type} />
                    <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ values, index }, rowIndex) => (
            <tr key={index} className={rowIndex % 2 ? 'bg-muted/20' : ''}>
              <th
                scope="row"
                className="border-r border-t border-border bg-muted/40 px-3 py-2 text-right text-xs font-normal tabular-nums text-muted-foreground"
              >
                {offset + rowIndex + 1}
              </th>
              {values.map((value, i) => (
                <td
                  key={i}
                  className="whitespace-nowrap border-r border-t border-border px-3 py-2 tabular-nums"
                >
                  {String(value ?? 'null')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="p-3 text-sm text-muted-foreground">The query returned no rows.</p>
      )}
    </div>
  );
}
