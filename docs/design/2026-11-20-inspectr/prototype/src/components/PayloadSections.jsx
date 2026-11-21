import { useState } from 'react';
import { Copy, List, Code2 } from 'lucide-react';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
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
            <List />
            Events
          </ToggleGroupItem>
          <ToggleGroupItem value="source" aria-label="Source view">
            <Code2 />
            Source
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      {mode === 'source' ? (
        <CodeSurface value={source} />
      ) : (
        <div className="events-layout">
          <div className="event-list" role="list" aria-label="Captured events">
            {frames.map((f, i) => (
              <button key={f.id} aria-pressed={selected === i} onClick={() => setSelected(i)}>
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
export function McpDetails({ operation: op }) {
  return (
    <div className="mcp-details">
      <div className="content-toolbar">
        <div>
          <p className="eyebrow">Tool call</p>
          <h2>{op.tool}</h2>
        </div>
        <span className="protocol-label">JSON-RPC 2.0</span>
      </div>
      <p className="muted-copy">
        Look up available and reserved inventory for a product and warehouse.
      </p>
      <h3>Arguments</h3>
      <CodeSurface value={op.body.params.arguments} />
      <h3>Structured result</h3>
      <CodeSurface value={op.response.result.structuredContent} />
      <h3>Content</h3>
      <CodeSurface value={op.response.result.content} />
      {op.frames && (
        <p className="muted-copy">
          Transport: text/event-stream. Captured frames are available in Response.
        </p>
      )}
    </div>
  );
}
