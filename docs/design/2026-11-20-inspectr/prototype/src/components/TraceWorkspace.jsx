import { useState } from 'react';
import { ArrowLeft, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { traceSteps } from '@/fixtures';
import { CodeSurface, Status } from './patterns';
import { cn } from '@/lib/utils';
export function TraceWorkspace({ onBack }) {
  const [selected, setSelected] = useState(2);
  const [search, setSearch] = useState('');
  const step = traceSteps[selected];
  return (
    <section className="trace-workspace">
      <header className="trace-heading">
        <div>
          <Button variant="ghost" onClick={onBack} aria-label="Back to request history">
            <ArrowLeft data-icon="inline-start" />
            Request History
          </Button>
          <h1>Trace timeline</h1>
          <p>
            Inventory lookup <span>trace-inventory-01</span>
          </p>
        </div>
        <div className="trace-stats">
          <Badge variant="secondary">MCP</Badge>
          <span>3 steps</span>
          <span>385 ms</span>
          <Status value={200} />
        </div>
      </header>
      <div className="trace-grid">
        <section className="trace-timeline">
          <div className="content-toolbar">
            <h2>Operations</h2>
            <Input
              aria-label="Filter trace steps"
              placeholder="Filter trace steps"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="timeline-axis">
            <span>0 ms</span>
            <span>100 ms</span>
            <span>200 ms</span>
            <span>385 ms</span>
          </div>
          {traceSteps.map(
            (s, i) =>
              s.name.includes(search) && (
                <button
                  key={s.name}
                  className={cn('trace-step', i === selected && 'selected')}
                  aria-label={'Trace step ' + (i + 1) + ': ' + s.name}
                  aria-pressed={selected === i}
                  onClick={() => setSelected(i)}
                >
                  <span className="trace-step-label">
                    <span>{i + 1}</span>
                    <strong>{s.name}</strong>
                    <span>{s.duration} ms</span>
                  </span>
                  <span className="timeline-track">
                    <span
                      className="timeline-bar"
                      style={{
                        marginLeft: (s.start / 385) * 100 + '%',
                        width: (s.duration / 385) * 100 + '%'
                      }}
                    />
                  </span>
                </button>
              )
          )}
          {!traceSteps.some((s) => s.name.includes(search)) && (
            <p className="empty-body">No matching trace steps.</p>
          )}
          <Button variant="ghost" className="timeline-reset" onClick={() => setSearch('')}>
            <Maximize2 data-icon="inline-start" />
            Show full trace
          </Button>
        </section>
        <section className="trace-detail">
          <div className="content-toolbar">
            <div>
              <p className="eyebrow">Selected operation</p>
              <h2>{step.name}</h2>
            </div>
            <Status value={200} />
          </div>
          <p className="muted-copy">
            POST {step.path} · {step.duration} ms
          </p>
          <Tabs defaultValue="request" key={selected}>
            <TabsList variant="line">
              <TabsTrigger value="request">Request</TabsTrigger>
              <TabsTrigger value="response">Response</TabsTrigger>
            </TabsList>
            <TabsContent value="request">
              <CodeSurface value={step.request} />
            </TabsContent>
            <TabsContent value="response">
              <CodeSurface value={step.response} />
            </TabsContent>
          </Tabs>
        </section>
      </div>
    </section>
  );
}
