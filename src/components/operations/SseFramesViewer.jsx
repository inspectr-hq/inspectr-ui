import React, { useId, useMemo, useState } from 'react';
import Editor from '@monaco-editor/react';
import { useInspectrColorScheme } from '../ui/theme';
import {
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiCodeLine,
  RiLayoutLeftLine,
  RiListUnordered
} from '@remixicon/react';
import { parseSseStream, serializeSseFrames } from '../../utils/sse.js';
import {
  defineMonacoThemes,
  getMonacoTheme,
  INSPECTR_MONACO_FONT
} from '../../utils/monacoTheme.js';
import { Button } from '../ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/table';
import { InspectionCopyButton } from '../ui/inspection-details';

const payloadText = (data) =>
  typeof data === 'string' ? data : data === undefined ? '' : JSON.stringify(data);

function payload(frame) {
  const raw = payloadText(frame.data);
  try {
    return { raw, formatted: JSON.stringify(JSON.parse(raw), null, 2), isJson: true };
  } catch {
    return { raw, formatted: raw, isJson: false };
  }
}

function timestamp(frame) {
  const value = frame.timestamp ?? frame.time;
  if (value == null) return 0;
  const numeric = Number(value);
  if (Number.isFinite(numeric)) return numeric;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function displayTime(frame) {
  const value = frame.timestamp ?? frame.time;
  if (value == null) return '';
  // Some captures carry a formatted clock time rather than an absolute timestamp.
  if (typeof value === 'string' && /^\d{2}:\d{2}:\d{2}/.test(value)) return value;
  const date = new Date(timestamp(frame));
  if (typeof value === 'string' && timestamp(frame) === 0 && Number.isNaN(Date.parse(value))) {
    return value;
  }
  const pad = (part, length = 2) => String(part).padStart(length, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
}

function EventBadge({ type = 'message' }) {
  const colors = [
    'bg-stream text-stream-foreground',
    'bg-success text-success-foreground',
    'bg-warning text-warning-foreground',
    'bg-mcp-resource text-mcp-resource-foreground',
    'bg-mcp-prompt text-mcp-prompt-foreground'
  ];
  const hash = [...type].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  return (
    <span
      className={`sse-event-badge ${type === 'comment' ? 'bg-muted text-muted-foreground' : colors[hash % colors.length]}`}
    >
      {type}
    </span>
  );
}

function PayloadEditor({ value, language = 'json', height }) {
  const colorScheme = useInspectrColorScheme();
  const editorHeight = height ?? Math.max(180, Math.min(480, value.split('\n').length * 20 + 24));
  return (
    <Editor
      height={`${editorHeight}px`}
      language={language}
      value={value}
      theme={getMonacoTheme(colorScheme)}
      beforeMount={defineMonacoThemes}
      options={{
        readOnly: true,
        minimap: { enabled: false },
        automaticLayout: true,
        fontFamily: INSPECTR_MONACO_FONT,
        fontSize: 13,
        lineHeight: 20,
        padding: { top: 12, bottom: 12 },
        renderLineHighlight: 'none',
        tabSize: 2,
        scrollBeyondLastLine: false
      }}
    />
  );
}

/** Shared SSE inspection. Capture indices keep repeated/missing event IDs independent. */
const SseFramesViewer = ({ frames, raw, mode: controlledMode, onModeChange, singleJson }) => {
  const items = useMemo(() => (frames?.length ? frames : parseSseStream(raw)), [frames, raw]);
  const [internalMode, setMode] = useState('events');
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [expanded, setExpanded] = useState({});
  const [sort, setSort] = useState({ key: 'time', direction: 'asc' });
  const id = useId();
  const hasJsonView = singleJson !== undefined;
  const requestedMode = controlledMode ?? internalMode;
  const mode = requestedMode === 'json' && !hasJsonView ? 'events' : requestedMode;
  const source = raw || serializeSseFrames(items);
  const entries = useMemo(() => {
    const direction = sort.direction === 'asc' ? 1 : -1;
    return items
      .map((frame, index) => ({ frame, index }))
      .sort((a, b) => {
        if (sort.key === 'time') return direction * (timestamp(a.frame) - timestamp(b.frame));
        const field = sort.key === 'type' ? 'event' : sort.key;
        return direction * String(a.frame[field] ?? '').localeCompare(String(b.frame[field] ?? ''));
      });
  }, [items, sort]);
  const selected = entries.find(({ index }) => index === selectedIndex) ?? entries[0];
  const selectedPayload = selected ? payload(selected.frame) : null;
  const sortBy = (key) => {
    setSort((current) =>
      current.key !== key
        ? { key, direction: 'asc' }
        : current.direction === 'asc'
          ? { key, direction: 'desc' }
          : { key: 'time', direction: 'asc' }
    );
  };
  const changeMode = (value) => {
    setMode(value);
    onModeChange?.(value);
  };

  return (
    <Tabs value={mode} onValueChange={changeMode} className="sse-viewer">
      <div className="sse-toolbar">
        <span className="sse-count">
          {items.length} captured {items.length === 1 ? 'event' : 'events'}
        </span>
        <TabsList aria-label="SSE representation" className="sse-mode-tabs">
          <TabsTrigger value="events">
            <RiLayoutLeftLine aria-hidden="true" />
            Events
          </TabsTrigger>
          <TabsTrigger value="list">
            <RiListUnordered aria-hidden="true" />
            List
          </TabsTrigger>
          <TabsTrigger value="source">
            <RiCodeLine aria-hidden="true" />
            Source
          </TabsTrigger>
          {hasJsonView && <TabsTrigger value="json">JSON</TabsTrigger>}
        </TabsList>
      </div>
      <TabsContent value="events" className="sse-mode-content">
        {mode === 'events' &&
          (selected ? (
            <div className="sse-events-layout">
              <div className="sse-event-list" role="group" aria-label="Captured events">
                {entries.map(({ frame, index }, position) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={`Inspect event ${position + 1}: ${frame.event || 'message'} ${displayTime(frame) || `Event ${position + 1}`}`}

                    aria-pressed={selected.index === index}
                    onClick={() => setSelectedIndex(index)}
                  >
                    <strong>{frame.event || 'message'}</strong>{' '}
                    <span>{displayTime(frame) || `Event ${position + 1}`}</span>
                  </button>
                ))}
              </div>
              <section className="sse-event-detail" aria-label="Selected event payload">
                <div className="sse-payload-heading">
                  <span className="sse-event-id">
                    {selected.frame.id ?? `Event ${selected.index + 1}`}
                  </span>
                  <InspectionCopyButton value={selectedPayload.raw} label="Copy event payload" />
                </div>
                {!selectedPayload.isJson && /^\s*[{[]/.test(selectedPayload.raw) && (
                  <p className="sse-payload-warning" role="status">
                    Invalid JSON. Original payload is preserved below.
                  </p>
                )}
                <PayloadEditor
                  value={selectedPayload.formatted}
                  language={selectedPayload.isJson ? 'json' : 'plaintext'}
                />
              </section>
            </div>
          ) : (
            <p className="sse-empty">No event frames</p>
          ))}
      </TabsContent>
      <TabsContent value="list" className="sse-mode-content">
        {mode === 'list' &&
          (entries.length ? (
            <Table className="sse-frame-table" aria-label="Captured event list">
              <TableHeader>
                <TableRow>
                  {['id', 'type', 'data', 'time'].map((key) => {
                    const label = key === 'id' ? 'ID' : key[0].toUpperCase() + key.slice(1);
                    return (
                      <TableHead
                        key={key}
                        aria-sort={
                          sort.key === key
                            ? sort.direction === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : 'none'
                        }
                      >
                        <button
                          type="button"
                          aria-label={`Sort by ${label}`}
                          onClick={() => sortBy(key)}
                        >
                          {label}
                          {sort.key === key &&
                            (sort.direction === 'asc' ? (
                              <RiArrowUpSLine aria-hidden="true" />
                            ) : (
                              <RiArrowDownSLine aria-hidden="true" />
                            ))}
                        </button>
                      </TableHead>
                    );
                  })}
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map(({ frame, index }) => {
                  const data = payload(frame);
                  const isOpen = Boolean(expanded[index]);
                  return (
                    <React.Fragment key={index}>
                      <TableRow>
                        <TableCell className="sse-id-cell">{frame.id ?? ''}</TableCell>
                        <TableCell>
                          <EventBadge type={frame.event || 'message'} />
                        </TableCell>
                        <TableCell className="sse-data-cell">
                          <div className="sse-data-row">
                            <code>
                              {isOpen && data.raw.length > 120
                                ? `${data.raw.slice(0, 120)}…`
                                : data.raw}
                            </code>
                            {data.isJson && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                title={isOpen ? 'Show raw data' : 'Show formatted JSON'}
                                aria-expanded={isOpen}
                                aria-controls={`${id}-frame-${index}`}
                                onClick={() =>
                                  setExpanded((current) => ({
                                    ...current,
                                    [index]: !current[index]
                                  }))
                                }
                              >
                                {isOpen ? 'RAW' : 'JSON'}
                              </Button>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="sse-time-cell">{displayTime(frame)}</TableCell>
                      </TableRow>
                      {isOpen && data.isJson && (
                        <TableRow>
                          <TableCell colSpan={4} className="sse-expanded-cell">
                            <div id={`${id}-frame-${index}`}>
                              <div className="sse-payload-heading">
                                <span>Formatted payload</span>
                                <InspectionCopyButton
                                  value={data.formatted}
                                  label="Copy formatted event payload"
                                />
                              </div>
                              <PayloadEditor value={data.formatted} />
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <p className="sse-empty">No event frames</p>
          ))}
      </TabsContent>
      <TabsContent value="source" className="sse-mode-content">
        {mode === 'source' && (
          <>
            <div className="sse-source-heading">
              <span>{raw ? 'Captured source' : 'Reconstructed from captured frames'}</span>
              <InspectionCopyButton value={source} label="Copy SSE source" />
            </div>
            <PayloadEditor value={source} language="plaintext" />
          </>
        )}
      </TabsContent>
      {hasJsonView && (
        <TabsContent value="json" className="sse-mode-content">
          {mode === 'json' && <PayloadEditor value={JSON.stringify(singleJson, null, 2)} />}
        </TabsContent>
      )}
    </Tabs>
  );
};

export default SseFramesViewer;
