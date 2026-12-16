import { Fragment, useState } from 'react';
import { Copy, List, Code2, PanelsTopLeft, ArrowUp, ArrowDown } from 'lucide-react';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell
} from '@/components/ui/table';
import { CodeSurface, copyText } from './patterns';
import { pretty } from '@/fixtures';
export function KeyValues({ items, empty }) {
  return items.length ? (
    <dl className="key-values">
      {items.map(({ name, value }, i) => (
        <div key={name + i}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  ) : (
    <p className="empty-body">{empty}</p>
  );
}
export function SseViewer({ frames }) {
  const [mode, setMode] = useState('events');
  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState({});
  const [sort, setSort] = useState({ key: 'time', direction: 'asc' });
  const entries = frames
    .map((frame, index) => ({ frame, index }))
    .sort((a, b) => {
      const value = (item) =>
        sort.key === 'data' ? pretty(item.frame.data) : (item.frame[sort.key] ?? '');
      return (sort.direction === 'asc' ? 1 : -1) * String(value(a)).localeCompare(String(value(b)));
    });
  const sortBy = (key) =>
    setSort((current) =>
      current.key !== key
        ? { key, direction: 'asc' }
        : current.direction === 'asc'
          ? { key, direction: 'desc' }
          : { key: 'time', direction: 'asc' }
    );
  const formatted = (data) => {
    if (typeof data !== 'string') return { json: true, value: data };
    try {
      return { json: true, value: JSON.parse(data) };
    } catch {
      return { json: false, value: data };
    }
  };
  const frame = frames[selected];
  const source = frames
    .map(
      (f) =>
        'id: ' +
        f.id +
        '\nevent: ' +
        f.event +
        '\ndata: ' +
        (typeof f.data === 'string' ? f.data : JSON.stringify(f.data)) +
        '\n'
    )
    .join('\n');
  return (
    <div className="sse-viewer">
      <div className="content-toolbar">
        <span>
          {frames.length} captured {frames.length === 1 ? 'event' : 'events'}
        </span>
        <ToggleGroup
          type="single"
          value={mode}
          onValueChange={(v) => v && setMode(v)}
          variant="outline"
          spacing={0}
          aria-label="SSE representation"
        >
          <ToggleGroupItem value="events" aria-label="Events view">
            <PanelsTopLeft />
            Events
          </ToggleGroupItem>
          <ToggleGroupItem value="list" aria-label="List view">
            <List />
            List
          </ToggleGroupItem>
          <ToggleGroupItem value="source" aria-label="Source view">
            <Code2 />
            Source
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      {mode === 'source' ? (
        <CodeSurface value={source} />
      ) : mode === 'list' ? (
        <Table className="sse-list-table" aria-label="Captured event list">
          <TableHeader>
            <TableRow>
              {[
                ['id', 'ID'],
                ['event', 'Type'],
                ['data', 'Data'],
                ['time', 'Time']
              ].map(([key, label]) => (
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
                  <button type="button" aria-label={`Sort by ${label}`} onClick={() => sortBy(key)}>
                    {label}
                    {sort.key === key && (sort.direction === 'asc' ? <ArrowUp /> : <ArrowDown />)}
                  </button>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map(({ frame: item, index }) => {
              const content = formatted(item.data);
              return (
                <Fragment key={index}>
                  <TableRow>
                    <TableCell>{item.id}</TableCell>
                    <TableCell>
                      <span className="sse-list-type">{item.event || 'message'}</span>
                    </TableCell>
                    <TableCell>
                      <div className="sse-list-data">
                        <code>
                          {typeof item.data === 'string' ? item.data : JSON.stringify(item.data)}
                        </code>
                        {content.json && (
                          <Button
                            variant="outline"
                            aria-expanded={Boolean(expanded[index])}
                            onClick={() =>
                              setExpanded((current) => ({ ...current, [index]: !current[index] }))
                            }
                          >
                            {expanded[index] ? 'RAW' : 'JSON'}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{item.time}</TableCell>
                  </TableRow>
                  {expanded[index] && (
                    <TableRow>
                      <TableCell colSpan={4}>
                        <CodeSurface value={content.value} />
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      ) : (
        <div className="events-layout">
          <div className="event-list" role="list" aria-label="Captured events">
            {frames.map((f, i) => (
              <button key={i} aria-pressed={selected === i} onClick={() => setSelected(i)}>
                <strong>{f.event}</strong>
                <span>{f.time}</span>
              </button>
            ))}
          </div>
          <div className="event-detail">
            <div className="content-toolbar">
              <span>{frame.id}</span>
            </div>
            {typeof frame.data === 'string' && (
              <p role="alert" className="payload-warning">
                Invalid JSON. Original payload is preserved below.
              </p>
            )}
            <CodeSurface value={frame.data} />
          </div>
        </div>
      )}
    </div>
  );
}
export function PayloadSections({ operation: op, response = false }) {
  const [open, setOpen] = useState(['body']);
  const headers = response ? op.responseHeaders : op.requestHeaders;
  const body = response ? op.response : op.body;
  return (
    <Accordion type="multiple" value={open} onValueChange={setOpen} className="payload-sections">
      {!response && (
        <AccordionItem value="query">
          <AccordionTrigger>
            <span>
              Query parameters <span className="section-count">({op.query.length})</span>
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <KeyValues items={op.query} empty="No query parameters were sent." />
          </AccordionContent>
        </AccordionItem>
      )}
      <AccordionItem value="headers">
        <AccordionTrigger>
          <span>
            Headers <span className="section-count">({headers.length})</span>
          </span>
        </AccordionTrigger>
        <AccordionContent>
          <KeyValues items={headers} empty="No headers were captured." />
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="body" className="body-section">
        <AccordionTrigger>Body</AccordionTrigger>
        {open.includes('body') && (
          <Button
            variant="ghost"
            className="body-copy"
            onClick={() => copyText(pretty(body) || '', 'Body copied')}
          >
            <Copy data-icon="inline-start" />
            Copy
          </Button>
        )}
        <AccordionContent>
          {response && op.frames ? <SseViewer frames={op.frames} /> : <CodeSurface value={body} />}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
