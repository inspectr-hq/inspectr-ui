import React, { useState } from 'react';
import { RiArrowDownSLine, RiCheckLine } from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import { Popover, PopoverTrigger, PopoverContent } from '../ui/popover.jsx';
import { formatTimestamp } from '../../utils/formatters.js';

export default function TraceFilterPicker({ options = [], value = '', onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const matches = options.filter((trace) =>
    trace.trace_id.toLowerCase().includes(search.trim().toLowerCase())
  );
  return (
    <div className="operation-filter-field">
      <label htmlFor="operation-filter-trace">Trace ID</label>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSearch('');
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id="operation-filter-trace"
            type="button"
            variant="outline"
            className="w-full justify-between font-normal"
            aria-label="Select trace"
          >
            <span className="min-w-0 truncate">{value || 'Select a trace...'}</span>
            <RiArrowDownSLine aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 max-w-[85vw] space-y-2 p-2">
          <Input
            aria-label="Search traces"
            placeholder="Search trace IDs..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="max-h-64 overflow-y-auto" aria-label="Captured traces">
            {matches.map((trace) => (
              <button
                type="button"
                key={trace.trace_id}
                className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-accent focus-visible:bg-accent"
                onClick={() => {
                  onChange(trace.trace_id);
                  setOpen(false);
                  setSearch('');
                }}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-mono text-caption">{trace.trace_id}</span>
                  <span className="block text-caption text-muted-foreground">
                    {trace.operation_count}{' '}
                    {trace.operation_count === 1 ? 'operation' : 'operations'}
                    {' · '}
                    {trace.first_seen ? formatTimestamp(trace.first_seen) : 'Start unknown'}
                  </span>
                </span>
                {value === trace.trace_id && <RiCheckLine aria-hidden="true" className="size-4" />}
              </button>
            ))}
            {!matches.length && (
              <p className="px-2 py-3 text-caption text-muted-foreground" role="status">
                {search ? 'No matching traces' : 'No captured traces'}
              </p>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
