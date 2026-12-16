// src/components/tracing/TraceTimelineMode.jsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card } from '../ui/card';
import TraceOperationDetail from './TraceOperationDetail.jsx';
import TraceOperationMcpDetail from './TraceOperationMcpDetail.jsx';
import { pickAgentLabel } from './traceUtils.js';
import { useTraceExplorer } from './useTraceExplorer.js';
import useInspectrStorage from '../../hooks/useInspectrStorage.jsx';
import useTraceFilters from '../../hooks/useTraceFilters.jsx';
import { countTraceFilters } from '../../utils/traceFilters.js';
import { fetchCompleteTrace, matchesTraceOperation } from './traceQuery.js';
import { normalizeTraceOperation } from './traceUtils.js';
import TraceGroupRow from './timeline/TraceGroupRow.jsx';
import PanelResizer from './timeline/PanelResizer.jsx';
import TraceTimelineHeader from './timeline/TraceTimelineHeader.jsx';
import TraceMetadata from './timeline/TraceMetadata.jsx';
import TraceEmptyStates from './timeline/TraceEmptyStates.jsx';
import { getOperationTiming } from './traceUtils.js';
import ListPagination from '../ListPagination.jsx';
import TraceTimelineFilterPanel from './TraceTimelineFilterPanel.jsx';
import { isMcpOperation } from '../../utils/mcp.js';
import { useInspectr } from '../../context/InspectrContext.jsx';

const toId = (value) => (value == null ? null : String(value));
const DEFAULT_TIMELINE_WIDTH = 56;
const MIN_TIMELINE_WIDTH = 30;
const MAX_TIMELINE_WIDTH = 75;
const TIMELINE_WIDTH_STORAGE_KEY = 'traceTimelineWidth';
const PANEL_MAX_HEIGHT = 'calc(100vh - 64px)';

const deriveGroupLabel = (operations) => {
  if (!operations.length) return 'Trace group';
  const primary = operations[0];
  return (
    pickAgentLabel(primary) ||
    primary.traceInfo?.source ||
    (primary.correlationId ? `Correlation ${primary.correlationId}` : null) ||
    `${primary.method} ${primary.path}`
  );
};

const deriveGroupSubtitle = (operations) => {
  if (!operations.length) return '';
  const primary = operations[0];
  return primary.path || primary.url || '';
};

const deriveGroupStatus = (operations) => {
  if (!operations.length) return null;
  return operations.reduce((max, op) => Math.max(max, op.status ?? 0), 0);
};

const toFiniteNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export default function TraceTimelineMode({
  operations: _legacyOperations = [],
  initialTraceId = null,
  initialOperationId = null,
  onTraceChange,
  onOperationChange,
  isActive = true
}) {
  const { client, setToast } = useInspectr();
  const { filters, setFilters, persistFilters, setPersistFilters } = useTraceFilters();
  const [search, setSearch] = useState('');
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const activeFiltersCount = countTraceFilters(filters);
  const hasQuery = activeFiltersCount > 0 || Boolean(search.trim());
  const loadAllOperations = hasQuery || isFilterPanelOpen;
  const {
    supportsTraces,
    traceList,
    traceListMeta,
    isTraceListLoading,
    traceListError,
    traceDetailError,
    traceDetailMeta,
    isTraceDetailLoading,
    selectedTraceId,
    setSelectedTraceId,
    traceSummary,
    traceSources,
    traceDurationMs,
    normalizedOperations,
    timeline,
    selectedOperationId,
    setSelectedOperationId,
    selectedOperation,
    refreshTraceList,
    refreshTraceDetail,
    traceDetailPage,
    setTraceDetailPage
  } = useTraceExplorer({
    initialTraceId,
    initialOperationId,
    onTraceChange,
    onOperationChange,
    isActive,
    loadAllOperations
  });

  const [expandedGroups, setExpandedGroups] = useState(() => new Set());
  const [timelineWidthRaw, setTimelineWidthRaw] = useInspectrStorage(
    TIMELINE_WIDTH_STORAGE_KEY,
    String(DEFAULT_TIMELINE_WIDTH)
  );
  const timelineWidth = useMemo(() => {
    const parsed = Number(timelineWidthRaw);
    if (Number.isFinite(parsed) && parsed >= MIN_TIMELINE_WIDTH && parsed <= MAX_TIMELINE_WIDTH) {
      return parsed;
    }
    return DEFAULT_TIMELINE_WIDTH;
  }, [timelineWidthRaw]);
  const isResizingRef = useRef(false);
  const panelContainerRef = useRef(null);
  const selectedOperationRef = useRef(null);
  const lastScrolledOperationIdRef = useRef(null);

  const baseStart = timeline.start;
  const baseDuration = timeline.duration;

  const filteredOperations = useMemo(
    () =>
      normalizedOperations.filter((operation) => matchesTraceOperation(operation, filters, search)),
    [normalizedOperations, filters, search]
  );
  const pageSize = Number(traceDetailMeta?.limit) || 200;
  const visibleOperations = useMemo(
    () =>
      loadAllOperations
        ? filteredOperations.slice((traceDetailPage - 1) * pageSize, traceDetailPage * pageSize)
        : filteredOperations,
    [filteredOperations, loadAllOperations, traceDetailPage, pageSize]
  );
  const paginationMeta = loadAllOperations
    ? {
        page: traceDetailPage,
        total_pages: Math.max(1, Math.ceil(filteredOperations.length / pageSize))
      }
    : traceDetailMeta;

  const updateFilters = (updater) => {
    setFilters(updater);
    setTraceDetailPage(1);
  };
  const clearQuery = () => {
    setFilters({});
    setSearch('');
    setTraceDetailPage(1);
  };

  const allGroups = useMemo(() => {
    if (!visibleOperations.length) return [];
    const bucket = new Map();

    visibleOperations.forEach((operation, index) => {
      const key = operation.correlationId || `__group-${index}`;
      if (!bucket.has(key)) {
        bucket.set(key, {
          id: key,
          operations: [],
          startMs: null,
          endMs: null,
          order: index
        });
      }
      const group = bucket.get(key);
      group.operations.push(operation);
      const { start, end } = getOperationTiming(operation, index);
      group.startMs = group.startMs === null ? start : Math.min(group.startMs, start);
      group.endMs = group.endMs === null ? end : Math.max(group.endMs, end);
    });

    return Array.from(bucket.values())
      .map((group) => ({
        ...group,
        label: deriveGroupLabel(group.operations),
        subtitle: deriveGroupSubtitle(group.operations),
        durationMs:
          group.startMs != null && group.endMs != null
            ? Math.max(group.endMs - group.startMs, 0)
            : 0,
        maxStatus: deriveGroupStatus(group.operations)
      }))
      .sort((a, b) => (a.startMs ?? 0) - (b.startMs ?? 0));
  }, [visibleOperations]);

  const groups = allGroups;

  const isRefreshingTrace = isTraceDetailLoading || isTraceListLoading;

  const handleRefresh = () => {
    refreshTraceList();
    refreshTraceDetail();
  };

  const handleTraceAction = async (action, scope) => {
    if (!selectedTraceId || !client?.traces?.get || pendingAction) return;
    setPendingAction(action);
    try {
      const result = await fetchCompleteTrace(client, selectedTraceId);
      const operations =
        scope === 'filtered'
          ? result.operations.filter((operation, index) =>
              matchesTraceOperation(normalizeTraceOperation(operation, index), filters, search)
            )
          : result.operations;
      const payload = {
        trace: result.trace || traceSummary,
        operations,
        ...(scope === 'filtered'
          ? {
              scope: 'filtered',
              filters: { ...filters, ...(search.trim() ? { search: search.trim() } : {}) }
            }
          : {})
      };
      const json = JSON.stringify(payload, null, 2);
      if (action === 'copy') {
        await navigator.clipboard.writeText(json);
      } else {
        const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        const safeTraceId = String(selectedTraceId).replace(/[^a-zA-Z0-9._-]/g, '_');
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `inspectr_trace_${safeTraceId}${scope === 'filtered' ? '_filtered' : ''}.json`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setToast?.({
        message: `${scope === 'filtered' ? 'Filtered operations' : 'Full trace'} ${action === 'copy' ? 'copied' : 'exported'} as JSON`,
        type: 'success'
      });
    } catch (error) {
      setToast?.({
        message: action === 'copy' ? 'Trace copy failed' : 'Trace export failed',
        subMessage: error?.message || 'Could not load this trace.',
        type: 'error'
      });
    } finally {
      setPendingAction(null);
    }
  };

  useEffect(() => {
    if (!groups.length) {
      setExpandedGroups(new Set());
      return;
    }
    setExpandedGroups(new Set(groups.map((group) => group.id)));
  }, [selectedTraceId, groups]);

  useEffect(() => {
    if (!visibleOperations.length) return;

    if (
      selectedOperationId &&
      visibleOperations.some((operation) => toId(operation.id) === selectedOperationId)
    ) {
      return;
    }

    const fallbackOperationId = toId(visibleOperations[0]?.id);
    if (fallbackOperationId && fallbackOperationId !== selectedOperationId) {
      setSelectedOperationId(fallbackOperationId);
    }
  }, [visibleOperations, selectedOperationId, setSelectedOperationId]);

  const selectedFilteredOperation = useMemo(() => {
    if (!selectedOperationId) return null;
    return (
      visibleOperations.find((operation) => toId(operation.id) === selectedOperationId) || null
    );
  }, [visibleOperations, selectedOperationId]);

  // Ensure the group containing the selected operation is expanded
  useEffect(() => {
    if (!selectedOperationId || !groups.length) return;

    const groupContainingOperation = groups.find((group) =>
      group.operations.some((op) => toId(op.id) === selectedOperationId)
    );

    if (groupContainingOperation) {
      setExpandedGroups((prev) => {
        if (prev.has(groupContainingOperation.id)) return prev;
        const next = new Set(prev);
        next.add(groupContainingOperation.id);
        return next;
      });
    }
  }, [selectedOperationId, groups]);

  // Auto-scroll to selected operation
  useEffect(() => {
    if (!selectedFilteredOperation) return;

    // Use a small timeout to allow the DOM to update after group expansion
    const timeoutId = setTimeout(() => {
      if (
        selectedOperationRef.current &&
        lastScrolledOperationIdRef.current !== selectedOperationId
      ) {
        selectedOperationRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest'
        });
        lastScrolledOperationIdRef.current = selectedOperationId;
      }
    }, 150);

    return () => clearTimeout(timeoutId);
  }, [selectedOperationId, selectedFilteredOperation, expandedGroups]);

  const stopResizing = useCallback(() => {
    isResizingRef.current = false;
  }, []);

  const handleMouseMove = useCallback(
    (event) => {
      if (!isResizingRef.current || !panelContainerRef.current) return;
      const rect = panelContainerRef.current.getBoundingClientRect();
      if (!rect.width) return;
      const rawPercent = ((event.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(Math.max(rawPercent, MIN_TIMELINE_WIDTH), MAX_TIMELINE_WIDTH);
      setTimelineWidthRaw(String(clamped));
    },
    [setTimelineWidthRaw]
  );

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopResizing);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [handleMouseMove, stopResizing]);

  const tokenTotals = useMemo(() => {
    let requestSum = 0;
    let responseSum = 0;
    let totalSum = 0;
    let hasRequest = false;
    let hasResponse = false;
    let hasTotal = false;

    filteredOperations.forEach((operation) => {
      if (!operation) return;
      const meta =
        operation?.meta?.mcp ||
        operation?.raw?.meta?.mcp ||
        operation?.meta?.trace?.mcp ||
        operation?.raw?.meta?.trace?.mcp;
      const tokens = meta?.tokens;
      if (!tokens) return;

      const req = toFiniteNumber(tokens.request);
      const res = toFiniteNumber(tokens.response);
      const tot = toFiniteNumber(tokens.total);

      if (req !== null) {
        hasRequest = true;
        requestSum += req;
      }
      if (res !== null) {
        hasResponse = true;
        responseSum += res;
      }
      if (tot !== null) {
        hasTotal = true;
        totalSum += tot;
      } else if (req !== null || res !== null) {
        hasTotal = true;
        totalSum += (req ?? 0) + (res ?? 0);
      }
    });

    const hasAny = hasRequest || hasResponse || hasTotal;
    if (!hasAny) return null;

    return {
      request: hasRequest ? requestSum : null,
      response: hasResponse ? responseSum : null,
      total: hasTotal ? totalSum : null
    };
  }, [filteredOperations]);

  const totalOperationCount =
    toFiniteNumber(
      traceDetailMeta?.total ?? traceSummary?.operation_count ?? normalizedOperations.length
    ) ?? normalizedOperations.length;
  const statusOptions = useMemo(() => {
    const values = new Set();
    normalizedOperations.forEach((op) => {
      if (op?.status != null) values.add(String(op.status));
    });
    return Array.from(values).sort((a, b) => a.localeCompare(b));
  }, [normalizedOperations]);

  const methodOptions = useMemo(() => {
    const values = new Set();
    normalizedOperations.forEach((op) => {
      if (op?.method) values.add(op.method.toUpperCase());
    });
    return Array.from(values).sort((a, b) => a.localeCompare(b));
  }, [normalizedOperations]);

  const tagOptions = useMemo(() => {
    const values = new Set();
    normalizedOperations.forEach((op) => {
      if (Array.isArray(op.tags)) {
        op.tags.forEach((tag) => values.add(tag.display));
      }
    });
    return Array.from(values).sort((a, b) => a.localeCompare(b));
  }, [normalizedOperations]);

  const hostOptions = useMemo(() => {
    const values = new Set();
    normalizedOperations.forEach((op) => {
      if (op?.host) values.add(op.host);
    });
    return Array.from(values).sort((a, b) => a.localeCompare(b));
  }, [normalizedOperations]);

  const mcpOptions = useMemo(() => {
    const tool = new Set();
    const resource = new Set();
    const prompt = new Set();
    const category = new Set();
    const method = new Set();

    normalizedOperations.forEach((op) => {
      const rawMeta = op?.raw?.meta || {};
      const traceMeta = rawMeta.trace || {};
      const mcpMeta = rawMeta.mcp || traceMeta.mcp || op?.meta?.mcp;
      if (!mcpMeta) return;
      if (mcpMeta.category) category.add(mcpMeta.category);
      if (mcpMeta.method) method.add(mcpMeta.method);
      if (mcpMeta.name && mcpMeta.category === 'tool') tool.add(mcpMeta.name);
      if (mcpMeta.name && mcpMeta.category === 'resource') resource.add(mcpMeta.name);
      if (mcpMeta.name && mcpMeta.category === 'prompt') prompt.add(mcpMeta.name);
    });

    const toList = (set) => Array.from(set).sort((a, b) => a.localeCompare(b));
    return {
      tool: toList(tool),
      resource: toList(resource),
      prompt: toList(prompt),
      category: toList(category),
      method: toList(method)
    };
  }, [normalizedOperations]);

  const hasMcpOperations = useMemo(
    () => normalizedOperations.some((op) => isMcpOperation(op)),
    [normalizedOperations]
  );

  // Check if we should show an empty state
  if (
    !supportsTraces ||
    (isTraceListLoading && !traceList.length) ||
    (traceListError && !traceList.length) ||
    !traceList.length
  ) {
    return (
      <TraceEmptyStates
        supportsTraces={supportsTraces}
        isTraceListLoading={isTraceListLoading}
        traceList={traceList}
        traceListError={traceListError}
      />
    );
  }

  const handleToggleGroup = (groupId) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  };

  return (
    <div
      ref={panelContainerRef}
      className="flex flex-col gap-3 min-[901px]:flex-row min-[901px]:gap-x-0"
      style={{ maxHeight: PANEL_MAX_HEIGHT, '--trace-timeline-width': `${timelineWidth}%` }}
    >
      <Card
        id="trace-timeline"
        className="trace-overview-panel w-full min-w-0 overflow-y-auto rounded-inspectr-small border border-border p-4 min-[901px]:shrink-0 dark:border-dark-inspectr-border"
        style={{ maxHeight: PANEL_MAX_HEIGHT }}
      >
        <TraceTimelineHeader
          operationCount={totalOperationCount}
          onTraceAction={handleTraceAction}
          pendingAction={pendingAction}
          hasQuery={hasQuery}
          search={search}
          onSearchChange={(value) => {
            setSearch(value);
            setTraceDetailPage(1);
          }}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshingTrace}
          hasError={!!traceDetailError}
          traceSources={traceSources}
          onOpenFilters={() => setIsFilterPanelOpen(true)}
          activeFiltersCount={activeFiltersCount}
          isFiltersOpen={isFilterPanelOpen}
        />

        {hasQuery && (
          <div className="trace-active-filters" aria-live="polite">
            <span>
              {isTraceDetailLoading
                ? 'Finding matching operations…'
                : `${filteredOperations.length} of ${totalOperationCount} operations`}
              {activeFiltersCount > 0 &&
                ` · ${activeFiltersCount} active ${activeFiltersCount === 1 ? 'filter' : 'filters'}`}
            </span>
            <button type="button" onClick={clearQuery}>
              {search.trim() && activeFiltersCount
                ? 'Clear search and filters'
                : search.trim()
                  ? 'Clear search'
                  : 'Clear filters'}
            </button>
          </div>
        )}
        <div className="trace-overview-body">
          <TraceMetadata
            traceSummary={traceSummary}
            traceDurationMs={
              normalizedOperations.length
                ? Math.max(traceDurationMs ?? 0, timeline.duration)
                : traceDurationMs
            }
            traceDetailMeta={paginationMeta}
            traceListMeta={traceListMeta}
            isTraceDetailLoading={isTraceDetailLoading}
            operationCount={visibleOperations.length}
            hasActiveFilters={activeFiltersCount > 0}
            tokenTotals={tokenTotals}
          />

          {traceDetailError ? (
            <Card className="rounded-inspectr-small border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-900/20 dark:text-rose-300">
              Failed to load trace details: {traceDetailError.message || 'Unexpected error'}
            </Card>
          ) : null}

          <div className="trace-timeline-groups">
            {/*{renderTraceSummaryBar()}*/}
            {/*{renderTimelineTrack()}*/}
            {/*<div className="relative hidden h-8 w-full items-center justify-between rounded-inspectr-small border border-dashed border-slate-200 px-3 text-xs text-inspectr-content-subtle dark:border-slate-700 dark:text-dark-inspectr-content lg:flex">*/}
            {/*  {timelineTicks.map((tick) => (*/}
            {/*    <div key={tick.id} className="relative flex-1">*/}
            {/*      <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap">*/}
            {/*        {tick.label}*/}
            {/*      </span>*/}
            {/*      {tick.id > 0 && tick.id < timelineTicks.length - 1 ? (*/}
            {/*        <span className="absolute inset-y-2 left-1/2 w-px -translate-x-1/2 bg-slate-300 dark:bg-slate-700" />*/}
            {/*      ) : null}*/}
            {/*    </div>*/}
            {/*  ))}*/}
            {/*</div>*/}
            {groups.length ? (
              groups.map((group) => (
                <TraceGroupRow
                  key={group.id}
                  group={group}
                  isExpanded={expandedGroups.has(group.id)}
                  onToggle={handleToggleGroup}
                  selectedOperationId={selectedOperationId}
                  onOperationSelect={setSelectedOperationId}
                  baseStart={baseStart}
                  baseDuration={baseDuration}
                  selectedOperationRef={selectedOperationRef}
                />
              ))
            ) : (
              <Card className="rounded-inspectr-small border border-dashed border-inspectr-border p-6 text-center text-sm text-inspectr-content-subtle dark:border-dark-inspectr-border dark:text-dark-inspectr-content">
                {hasQuery
                  ? 'No operations match your search and filters.'
                  : 'No operations recorded for this trace.'}
              </Card>
            )}
          </div>
        </div>
        <ListPagination
          meta={paginationMeta}
          currentPage={traceDetailPage}
          onPageChange={setTraceDetailPage}
          alwaysShow={false}
          compact
          ariaLabel="Trace operations pagination"
        />
      </Card>

      <PanelResizer
        className="hidden min-[901px]:flex min-[901px]:shrink-0"
        onMouseDown={() => {
          isResizingRef.current = true;
        }}
        onDoubleClick={() => {
          setTimelineWidthRaw(String(DEFAULT_TIMELINE_WIDTH));
        }}
      />

      <Card
        id="trace-details"
        className="trace-details-panel w-full min-w-0 overflow-y-auto rounded-inspectr-small border border-border min-[901px]:flex-1 dark:border-dark-inspectr-border"
        style={{ maxHeight: PANEL_MAX_HEIGHT }}
      >
        {isMcpOperation(selectedFilteredOperation) ? (
          <TraceOperationMcpDetail
            operation={selectedFilteredOperation}
            isLoading={isTraceDetailLoading}
          />
        ) : (
          <TraceOperationDetail
            operation={selectedFilteredOperation}
            isLoading={isTraceDetailLoading}
          />
        )}
      </Card>

      <TraceTimelineFilterPanel
        isOpen={isFilterPanelOpen}
        onClose={() => setIsFilterPanelOpen(false)}
        filters={filters}
        setFilters={updateFilters}
        statusOptions={statusOptions}
        methodOptions={methodOptions}
        tagOptions={tagOptions}
        mcpToolOptions={mcpOptions.tool}
        mcpResourceOptions={mcpOptions.resource}
        mcpPromptOptions={mcpOptions.prompt}
        mcpCategoryOptions={mcpOptions.category}
        mcpMethodOptions={mcpOptions.method}
        hostOptions={hostOptions}
        hasMcpOperations={hasMcpOperations}
        persistFilters={persistFilters}
        onPersistFiltersChange={setPersistFilters}
        totalCount={filteredOperations.length}
      />
    </div>
  );
}
