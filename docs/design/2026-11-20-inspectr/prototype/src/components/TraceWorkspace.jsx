import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChartGantt, ChevronDown, Filter, GripVertical, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { createTrace, emptyTraceFilters, matchesTraceFilters, traceTime } from '@/traceFixtures';
import { TraceInspector } from './TraceInspector';
import { McpIcon } from './McpIcon';
import { McpCategoryBadge } from './McpCategoryBadge';
import { TraceFilters } from './TraceFilters';
import { EmptyState, IconButton, Status } from './patterns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

function preferences(key) {
  try {
    const keep = localStorage.getItem('inspectr-prototype-trace-keep') === 'true';
    const stored = keep ? JSON.parse(localStorage.getItem(key) || '{}') : {};
    return {
      keep,
      filters: Object.fromEntries(
        Object.entries(emptyTraceFilters).map(([name, value]) => [
          name,
          typeof stored?.[name] === 'string' ? stored[name] : value
        ])
      )
    };
  } catch {
    return { keep: false, filters: { ...emptyTraceFilters } };
  }
}

function TimingBar({ start, duration, total, status, group = false }) {
  const offset = Math.max(0, Math.min(100, (start / total) * 100));
  const width = Math.max(0, Math.min(100 - offset, (duration / total) * 100));
  return (
    <span
      className={cn(
        'trace-timing-track',
        group ? 'is-group' : status >= 400 ? 'is-error' : 'is-success'
      )}
      data-status={status ?? 'unknown'}
      aria-hidden="true"
      title={`${start} ms offset · ${duration} ms duration`}
    >
      <span style={{ left: offset + '%', width: width + '%' }} />
    </span>
  );
}

export function TraceWorkspace({ origin, onBack }) {
  const trace = useMemo(() => createTrace(origin), [origin]);
  const storageKey = 'inspectr-prototype-trace-filters-' + origin.protocol;
  const [initial] = useState(() => preferences(storageKey));
  const [filters, setFilters] = useState(initial.filters);
  const [keep, setKeep] = useState(initial.keep);
  const [selectedId, setSelectedId] = useState(trace.originId);
  const [collapsed, setCollapsed] = useState(new Set());
  const [refreshing, setRefreshing] = useState(false);
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 900px)').matches);
  const panel = useRef(null);
  const timeline = useRef(null);
  const detail = useRef(null);
  useEffect(() => {
    const media = matchMedia('(max-width: 900px)');
    const update = () => setNarrow(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem('inspectr-prototype-trace-keep', String(keep));
      if (keep) localStorage.setItem(storageKey, JSON.stringify(filters));
      else localStorage.removeItem(storageKey);
    } catch {
      // The current filters remain usable when browser storage is unavailable.
    }
  }, [filters, keep, storageKey]);
  const filtered = trace.operations.filter((op) => matchesTraceFilters(op, filters));
  const selected = filtered.find((op) => op.id === selectedId) || filtered[0];
  const activeCount = Object.keys(filters).filter(
    (key) => filters[key] !== emptyTraceFilters[key]
  ).length;
  const buckets = new Map();
  for (const op of filtered) {
    if (!buckets.has(op.source)) buckets.set(op.source, []);
    buckets.get(op.source).push(op);
  }
  const groups = [...buckets].map(([source, ops]) => ({
    source,
    operations: ops,
    start: Math.min(...ops.map((op) => op.start)),
    end: Math.max(...ops.map((op) => op.start + op.duration))
  }));
  const tokens = filtered.reduce(
    (sum, op) => ({
      request: sum.request + (op.tokens?.request || 0),
      response: sum.response + (op.tokens?.response || 0)
    }),
    { request: 0, response: 0 }
  );
  const hasTokens = filtered.some((op) => op.tokens);
  function choose(id) {
    setSelectedId(id);
    if (narrow) requestAnimationFrame(() => detail.current?.scrollIntoView({ block: 'start' }));
  }
  function toggle(source) {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(source)) next.delete(source);
      else next.add(source);
      return next;
    });
  }
  async function refresh() {
    setRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 350));
    setRefreshing(false);
    toast.success('Trace refreshed', { description: 'Showing the local captured sample.' });
  }
  const timelinePane = (
    <div className="trace-timeline-slot" ref={timeline}>
      <section className="trace-timeline-panel" aria-label="Trace operations">
        <header className="trace-panel-heading">
          <h1>
            <ChartGantt aria-hidden="true" />
            Trace timeline
          </h1>
          <div className="trace-panel-actions">
            <TraceFilters
              operations={trace.operations}
              filters={filters}
              setFilters={setFilters}
              keep={keep}
              setKeep={setKeep}
              trigger={
                <Button
                  variant={activeCount ? 'secondary' : 'outline'}
                  aria-label="Filter trace operations"
                >
                  <Filter data-icon="inline-start" />
                  Filters{' '}
                  {activeCount > 0 && <span className="trace-filter-count">{activeCount}</span>}
                </Button>
              }
            />
            <IconButton
              label="Refresh trace"
              icon={RefreshCw}
              disabled={refreshing}
              onClick={refresh}
              className={refreshing ? 'is-pending' : undefined}
            />
            <Badge variant={trace.source === 'mcp' ? 'protocol' : 'secondary'}>
              {trace.source === 'mcp' && <McpIcon />}
              {trace.source}
            </Badge>
            <Badge variant="secondary">
              {filtered.length} {filtered.length === 1 ? 'step' : 'steps'}
            </Badge>
          </div>
        </header>
        <div className="trace-context">
          <div className="trace-context-id">
            <span>Trace</span>
            <code>{trace.id}</code>
          </div>
          {hasTokens && (
            <div className="trace-token-summary">
              <span>Token estimates</span>
              <div>
                <Badge variant="secondary">Request {tokens.request}</Badge>
                <Badge variant="secondary">Response {tokens.response}</Badge>
                <Badge variant="secondary">Total {tokens.request + tokens.response}</Badge>
              </div>
            </div>
          )}
          <dl className="trace-time-summary">
            <div>
              <dt>First step</dt>
              <dd>{traceTime(trace.firstSeen)}</dd>
            </div>
            <div>
              <dt>Last step</dt>
              <dd>{traceTime(trace.lastSeen)}</dd>
            </div>
            <div>
              <dt>Observed duration</dt>
              <dd>{trace.duration} ms</dd>
            </div>
          </dl>
        </div>
        <div className="trace-groups">
          {groups.length ? (
            groups.map((group) => (
              <Collapsible
                key={group.source}
                open={!collapsed.has(group.source)}
                onOpenChange={() => toggle(group.source)}
                className={cn(
                  'trace-operation-group',
                  group.operations.some((op) => op.id === selected?.id) && 'has-selection'
                )}
              >
                <CollapsibleTrigger asChild>
                  <button
                    className="trace-group-heading"
                    aria-label={`${collapsed.has(group.source) ? 'Expand' : 'Collapse'} ${group.source} group`}
                  >
                    <ChevronDown className="trace-group-chevron" aria-hidden="true" />
                    <span className="trace-group-identity">
                      <strong>{group.source}</strong>
                      <span>{group.operations[0].path}</span>
                    </span>
                    <span className="trace-row-timing">
                      <strong>{group.end - group.start} ms</strong>
                      <TimingBar
                        start={group.start}
                        duration={group.end - group.start}
                        total={trace.duration}
                        group
                      />
                      <Badge variant="secondary">{group.operations.length}</Badge>
                    </span>
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  {group.operations.map((op) => (
                    <button
                      key={op.id}
                      className={cn('trace-operation-row', selected?.id === op.id && 'is-selected')}
                      aria-label={`Trace step ${trace.operations.indexOf(op) + 1}: ${op.name}`}
                      aria-pressed={selected?.id === op.id}
                      onClick={() => choose(op.id)}
                      title={`${op.method} ${op.path} · ${traceTime(op.timestamp)}`}
                    >
                      <span
                        className={cn('trace-status-dot', op.status >= 400 && 'is-error')}
                        data-status={op.status ?? 'unknown'}
                        aria-hidden="true"
                      />
                      <span className="trace-row-identity">
                        <span className="trace-row-path">
                          <span className="http-method" data-method={op.method}>
                            {op.method}
                          </span>
                          <span>{op.path}</span>
                        </span>
                        <span className="trace-row-meta">
                          <time dateTime={op.timestamp}>{op.timestamp.slice(11, 23)}</time>
                          {op.protocol === 'mcp' && (
                            <McpCategoryBadge method={op.mcpMethod} category={op.category}>
                              {op.name}
                            </McpCategoryBadge>
                          )}
                        </span>
                      </span>
                      <span className="trace-row-timing">
                        <strong>{op.duration} ms</strong>
                        <TimingBar
                          start={op.start}
                          duration={op.duration}
                          total={trace.duration}
                          status={op.status}
                        />
                        <Status value={op.status} />
                      </span>
                    </button>
                  ))}
                </CollapsibleContent>
              </Collapsible>
            ))
          ) : (
            <div className="trace-no-matches">
              <EmptyState
                title="No matching operations"
                description="Try fewer filters to inspect this trace."
              />
              <Button variant="outline" onClick={() => setFilters({ ...emptyTraceFilters })}>
                Clear trace filters
              </Button>
            </div>
          )}
        </div>
        {activeCount > 0 && filtered.length > 0 && (
          <Button
            variant="ghost"
            className="trace-clear-filters"
            onClick={() => setFilters({ ...emptyTraceFilters })}
          >
            Clear trace filters
          </Button>
        )}
      </section>
    </div>
  );
  const inspectorPane = (
    <div className="trace-inspector-slot" ref={detail}>
      {narrow && (
        <Button
          variant="ghost"
          className="trace-back-to-operations"
          onClick={() => timeline.current?.scrollIntoView({ block: 'start' })}
        >
          <ArrowLeft data-icon="inline-start" />
          Back to trace operations
        </Button>
      )}
      <TraceInspector key={selected?.id || 'empty'} operation={selected} />
    </div>
  );
  return (
    <main className="trace-workspace trace-restored">
      <div className="trace-route-bar">
        <Button variant="ghost" onClick={onBack} aria-label="Back to request history">
          <ArrowLeft data-icon="inline-start" />
          Back to request
        </Button>
        <span>
          Trace <code>{trace.id}</code>
        </span>
      </div>
      <div className="trace-layout">
        {narrow ? (
          <div className="trace-stack">
            {timelinePane}
            {inspectorPane}
          </div>
        ) : (
          <ResizablePanelGroup orientation="horizontal">
            <ResizablePanel
              id="trace-timeline"
              panelRef={panel}
              defaultSize="56%"
              minSize={400}
              maxSize="70%"
            >
              {timelinePane}
            </ResizablePanel>
            <ResizableHandle
              aria-label="Resize trace panels"
              onDoubleClick={() => panel.current?.resize('56%')}
            >
              <span className="resize-grip" aria-hidden="true">
                <GripVertical />
              </span>
            </ResizableHandle>
            <ResizablePanel id="trace-inspector" minSize={360}>
              {inspectorPane}
            </ResizablePanel>
          </ResizablePanelGroup>
        )}
      </div>
    </main>
  );
}
