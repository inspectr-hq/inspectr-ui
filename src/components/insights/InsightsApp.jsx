// src/components/insights/InsightsApp.jsx

import React, { useEffect, useMemo, useState } from 'react';
import { TabsTrigger, Tabs, TabsList, TabsContent } from '../ui/tabs';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import '../../styles/insights.css';
import { useLiveQuery } from 'dexie-react-hooks';
import { useInspectr } from '../../context/InspectrContext.jsx';
import { parseHash } from '../../hooks/useHashRouter.jsx';
import EndpointMode from './EndpointMode.jsx';
import ListMode from './ListMode.jsx';
import TableMode from './TableMode.jsx';
import TimelineMode from './TimelineMode.jsx';
import TraceMode from './TraceMode.jsx';
import TraceTimelineMode from '../tracing/TraceTimelineMode.jsx';
import { formatChartLabel, normalizeOperation, endpointKey } from './insightsUtils.js';
import { MAX_CHART_POINTS } from './constants.js';

const TRACE_CLASSIC_VIEW = 'trace';
const TRACE_TIMELINE_VIEW = 'trace-timeline';

const INSIGHTS_TABS = [
  'endpoint',
  'list',
  'table',
  'timeline',
  TRACE_CLASSIC_VIEW,
  TRACE_TIMELINE_VIEW
];
const TRACE_CLASSIC_TAB_INDEX = INSIGHTS_TABS.indexOf(TRACE_CLASSIC_VIEW);
const TRACE_TIMELINE_TAB_INDEX = INSIGHTS_TABS.indexOf(TRACE_TIMELINE_VIEW);

const getTabIndexForParams = (view, traceId) => {
  if (view && INSIGHTS_TABS.includes(view)) {
    return INSIGHTS_TABS.indexOf(view);
  }
  if (traceId && TRACE_TIMELINE_TAB_INDEX >= 0) {
    return TRACE_TIMELINE_TAB_INDEX;
  }
  return 0;
};

const getInitialInsightsState = () => {
  if (typeof window === 'undefined') {
    return { tabIndex: 0, traceId: null, traceOperationId: null };
  }
  const { slug, params } = parseHash();
  if (slug !== 'insights') {
    return { tabIndex: 0, traceId: null, traceOperationId: null };
  }
  const traceId = params.trace || null;
  const traceOperationId = params.traceOp || params.operation || null;
  const view = params.view;
  const tabIndex = getTabIndexForParams(view, traceId);
  return { tabIndex, traceId, traceOperationId };
};

export default function InsightsApp() {
  const { client, eventDB } = useInspectr();
  const initialInsightsState = useMemo(() => getInitialInsightsState(), []);
  const [summary, setSummary] = useState(null);
  const [summaryRevision, setSummaryRevision] = useState(0);
  const [summaryError, setSummaryError] = useState(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [seriesState, setSeriesState] = useState({});
  const [tabIndex, setTabIndex] = useState(initialInsightsState.tabIndex);
  const [traceSelection, setTraceSelection] = useState({
    traceId: initialInsightsState.traceId,
    operationId: initialInsightsState.traceOperationId
  });

  const latestEventMeta =
    useLiveQuery(() => eventDB.db.events.orderBy('time').last(), [eventDB], null, {
      throttle: 300
    }) || null;

  const records =
    useLiveQuery(() => eventDB.db.events.orderBy('time').reverse().toArray(), [eventDB], [], {
      throttle: 200
    }) || [];

  const operations = useMemo(
    () =>
      records
        .map((record) => normalizeOperation(record))
        .filter(Boolean)
        .sort((a, b) => (b.timestampMs || 0) - (a.timestampMs || 0)),
    [records]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncFromHash = () => {
      const { slug, params } = parseHash();
      if (slug !== 'insights') return;
      const traceId = params.trace || null;
      const traceOperationId = params.traceOp || params.operation || null;
      const view = params.view;
      const nextTabIndex = getTabIndexForParams(view, traceId);

      setTabIndex(nextTabIndex);
      setTraceSelection((prev) => {
        if (prev.traceId === traceId && prev.operationId === traceOperationId) {
          return prev;
        }
        return { traceId, operationId: traceOperationId };
      });
    };

    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const updateInsightsHash = (patch = {}) => {
    if (typeof window === 'undefined') return;
    const { slug, params } = parseHash();
    const nextParams = slug === 'insights' ? { ...params } : {};

    Object.entries(patch).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '') {
        delete nextParams[key];
      } else {
        nextParams[key] = String(value);
      }
    });

    const search = new URLSearchParams();
    Object.entries(nextParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        search.set(key, value);
      }
    });
    const qs = search.toString();
    const nextHash = `#insights${qs ? `?${qs}` : ''}`;
    if (typeof window !== 'undefined' && window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  };

  const handleTabIndexChange = (index) => {
    setTabIndex(index);
    const viewKey = INSIGHTS_TABS[index] || 'endpoint';
    const isTraceView = viewKey === TRACE_CLASSIC_VIEW || viewKey === TRACE_TIMELINE_VIEW;
    updateInsightsHash({
      view: viewKey,
      trace: isTraceView ? (traceSelection.traceId ?? null) : null,
      traceOp: isTraceView ? (traceSelection.operationId ?? null) : null
    });
  };

  const handleTraceSelectionChange = (nextTraceId) => {
    const sameTrace = traceSelection.traceId === nextTraceId;
    const nextState = {
      traceId: nextTraceId || null,
      operationId: sameTrace ? traceSelection.operationId : null
    };
    if (
      traceSelection.traceId === nextState.traceId &&
      traceSelection.operationId === nextState.operationId
    ) {
      return;
    }
    setTraceSelection(nextState);

    const currentViewKey = INSIGHTS_TABS[tabIndex];
    const isTraceView =
      currentViewKey === TRACE_CLASSIC_VIEW || currentViewKey === TRACE_TIMELINE_VIEW;
    const targetViewKey = isTraceView ? currentViewKey : TRACE_TIMELINE_VIEW;

    updateInsightsHash({
      view: targetViewKey,
      trace: nextState.traceId ?? null,
      traceOp: nextState.operationId ?? null
    });

    if (!isTraceView && TRACE_TIMELINE_TAB_INDEX >= 0) {
      setTabIndex(TRACE_TIMELINE_TAB_INDEX);
    }
  };

  const handleOperationSelectionChange = (nextOperationId) => {
    const nextState = {
      traceId: traceSelection.traceId,
      operationId: nextOperationId || null
    };
    if (
      traceSelection.traceId === nextState.traceId &&
      traceSelection.operationId === nextState.operationId
    ) {
      return;
    }
    setTraceSelection(nextState);

    const currentViewKey = INSIGHTS_TABS[tabIndex];
    const isTraceView =
      currentViewKey === TRACE_CLASSIC_VIEW || currentViewKey === TRACE_TIMELINE_VIEW;
    const targetViewKey = isTraceView ? currentViewKey : TRACE_TIMELINE_VIEW;

    updateInsightsHash({
      view: targetViewKey,
      trace: nextState.traceId ?? null,
      traceOp: nextState.operationId ?? null
    });

    if (!isTraceView && TRACE_TIMELINE_TAB_INDEX >= 0) {
      setTabIndex(TRACE_TIMELINE_TAB_INDEX);
    }
  };

  useEffect(() => {
    if (!client?.operations?.summarize) return;

    let isMounted = true;
    const fetchSummary = async () => {
      setIsSummaryLoading(true);
      setSummaryError(null);
      try {
        const result = await client.operations.summarize();
        if (isMounted) {
          // Each successful response is a new snapshot, even if the client reuses arrays.
          // Retain existing series while the next snapshot refreshes them.
          setSummary({ ...result, summaries: [...(result?.summaries || [])] });
        }
      } catch (err) {
        if (isMounted) {
          setSummaryError(err);
        }
      } finally {
        if (isMounted) {
          setIsSummaryLoading(false);
        }
      }
    };

    fetchSummary();

    return () => {
      isMounted = false;
    };
  }, [client, latestEventMeta?.id, summaryRevision]);

  useEffect(() => {
    if (!client?.operations?.getSeries) return;
    if (!summary?.summaries?.length) return;

    let isMounted = true;

    const loadAllSeries = async () => {
      const endpoints = summary.summaries;

      await Promise.all(
        endpoints.map(async (ep) => {
          const key = endpointKey(ep.method, ep.path);

          setSeriesState((prev) => ({
            ...prev,
            [key]: { ...(prev[key] || {}), loading: true, error: null }
          }));

          try {
            const data = await client.operations.getSeries({
              method: ep.method,
              path: ep.path,
              seriesLimit: MAX_CHART_POINTS
            });

            if (!isMounted) return;
            setSeriesState((prev) => ({
              ...prev,
              [key]: { ...(prev[key] || {}), loading: false, data, error: null }
            }));
          } catch (err) {
            if (!isMounted) return;
            setSeriesState((prev) => ({
              ...prev,
              [key]: { ...(prev[key] || {}), loading: false, error: err }
            }));
          }
        })
      );
    };

    loadAllSeries();

    return () => {
      isMounted = false;
    };
  }, [client, summary?.summaries]);

  const endpoints = useMemo(() => {
    if (!summary?.summaries?.length) return [];
    return summary.summaries.map((endpoint) => {
      const key = endpointKey(endpoint.method, endpoint.path);
      const seriesEntry = seriesState[key] || {};
      const chartData = (seriesEntry.data?.series || []).slice(-MAX_CHART_POINTS).map((point) => ({
        time: formatChartLabel(point.ts),
        duration: point.duration ?? null,
        baseline: point.baseline ?? endpoint.averageDuration ?? null
      }));
      return {
        ...endpoint,
        key,
        chartData,
        seriesLoading: seriesEntry.loading ?? false,
        seriesError: seriesEntry.error || null
      };
    });
  }, [summary, seriesState]);

  const totalOperations = summary?.totals?.totalOperations ?? operations.length;
  const totalEndpoints = summary?.totals?.totalEndpoints;
  const errorCount = summary?.totals?.errorCount;
  const averageDuration = summary?.totals?.averageDuration;

  return (
    <section className="insights-shell" aria-label="Insights Explorer">
      <header className="insights-page-header">
        <div>
          <h1>Insights Explorer</h1>
          <p>Explore endpoint health, request patterns and traces</p>
        </div>
        <Badge variant="secondary">
          {isSummaryLoading ? 'Updating…' : `${totalOperations.toLocaleString()} operations`}
        </Badge>
      </header>
      <section
        className="insights-summary"
        aria-label="Traffic summary"
        aria-busy={isSummaryLoading}
      >
        <dl>
          {[
            ['Unique endpoints', totalEndpoints, ''],
            [
              'Errors',
              errorCount,
              totalOperations && errorCount != null
                ? `${Math.round((errorCount / totalOperations) * 100)}% of operations`
                : ''
            ],
            ['Average duration', averageDuration == null ? null : `${averageDuration} ms`, '']
          ].map(([label, value, context]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {value == null
                  ? isSummaryLoading
                    ? 'Loading…'
                    : 'Unavailable'
                  : typeof value === 'number'
                    ? value.toLocaleString()
                    : value}
                <span>{context}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      {summaryError && (
        <div className="insights-error" role="alert">
          <span>Failed to load endpoint summary: {summaryError.message || 'Unexpected error'}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSummaryRevision((revision) => revision + 1)}
          >
            Retry summary
          </Button>
        </div>
      )}

      <Tabs value={String(tabIndex)} onValueChange={(value) => handleTabIndexChange(Number(value))}>
        <TabsList aria-label="Insights views" className="insights-view-tabs">
          <TabsTrigger value="0">Endpoints</TabsTrigger>
          <TabsTrigger value="1">List</TabsTrigger>
          <TabsTrigger value="2">Table</TabsTrigger>
          <TabsTrigger value="3">Timeline</TabsTrigger>
          <TabsTrigger value="4">Trace explorer</TabsTrigger>
          <TabsTrigger value="5">Trace timeline</TabsTrigger>
        </TabsList>
        <div className="insights-view-content">
          <TabsContent value="0">
            {!(summaryError && !endpoints.length) && (
              <EndpointMode
                endpoints={endpoints}
                loading={isSummaryLoading && !endpoints.length}
                error={null}
              />
            )}
          </TabsContent>
          <TabsContent value="1">
            <ListMode operations={operations} />
          </TabsContent>
          <TabsContent value="2">
            <TableMode operations={operations} />
          </TabsContent>
          <TabsContent value="3">
            <TimelineMode operations={operations} />
          </TabsContent>
          <TabsContent value="4">
            <TraceMode
              operations={operations}
              initialTraceId={traceSelection.traceId}
              initialOperationId={traceSelection.operationId}
              onTraceChange={handleTraceSelectionChange}
              onOperationChange={handleOperationSelectionChange}
              isActive={tabIndex === TRACE_CLASSIC_TAB_INDEX}
            />
          </TabsContent>
          <TabsContent value="5">
            <TraceTimelineMode
              operations={operations}
              initialTraceId={traceSelection.traceId}
              initialOperationId={traceSelection.operationId}
              onTraceChange={handleTraceSelectionChange}
              onOperationChange={handleOperationSelectionChange}
              isActive={tabIndex === TRACE_TIMELINE_TAB_INDEX}
            />
          </TabsContent>
        </div>
      </Tabs>
    </section>
  );
}
