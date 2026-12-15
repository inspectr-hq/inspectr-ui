// src/components/tracing/TraceTimelineMode.jsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card } from '../ui/card';
import TraceOperationDetail from './TraceOperationDetail.jsx';
import TraceOperationMcpDetail from './TraceOperationMcpDetail.jsx';
import { pickAgentLabel } from './traceUtils.js';
import { useTraceExplorer } from './useTraceExplorer.js';
import useInspectrStorage from '../../hooks/useInspectrStorage.jsx';
import useTraceFilters from '../../hooks/useTraceFilters.jsx';
import { countTraceFilters, hasTraceFilterValue } from '../../utils/traceFilters.js';
import TraceGroupRow from './timeline/TraceGroupRow.jsx';
import PanelResizer from './timeline/PanelResizer.jsx';
import TraceTimelineHeader from './timeline/TraceTimelineHeader.jsx';
import TraceMetadata from './timeline/TraceMetadata.jsx';
import TraceEmptyStates from './timeline/TraceEmptyStates.jsx';
import { getOperationTiming } from './traceUtils.js';
import ListPagination from '../ListPagination.jsx';
import TraceTimelineFilterPanel from './TraceTimelineFilterPanel.jsx';
import { normalizeTagFilters } from '../../utils/normalizeTags.js';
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
    isActive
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
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [isExportingTrace, setIsExportingTrace] = useState(false);
  const { filters, setFilters, persistFilters, setPersistFilters } = useTraceFilters();

  const baseStart = timeline.start;
  const baseDuration = timeline.duration;

  const filteredOperations = useMemo(() => {
    if (!normalizedOperations.length) return [];

    const matchesMcpFilter = (value, selected) => {
      if (!Array.isArray(selected) || selected.length === 0) return true;
      if (!value) return false;
      const recordValues = Array.isArray(value) ? value : [value];
      const recordSet = new Set(recordValues.map((item) => String(item).toLowerCase()));
      return selected.some((item) => recordSet.has(String(item).toLowerCase()));
    };

    const matchesTags = (operationTags, selectedTags) => {
      if (!Array.isArray(selectedTags) || selectedTags.length === 0) return true;
      const normalizedFilterTokens = normalizeTagFilters(selectedTags);
      if (!normalizedFilterTokens.length) return true;
      const recordTokens = Array.isArray(operationTags)
        ? operationTags.map((tag) => tag.token)
        : [];
      return normalizedFilterTokens.every((token) => recordTokens.includes(token));
    };

    const getTokenTotal = (operation) => {
      const meta =
        operation?.meta?.mcp ||
        operation?.raw?.meta?.mcp ||
        operation?.meta?.trace?.mcp ||
        operation?.raw?.meta?.trace?.mcp;
      const tokens = meta?.tokens;
      if (!tokens) return null;
      const total = toFiniteNumber(tokens.total);
      if (total !== null) return total;
      const req = toFiniteNumber(tokens.request);
      const res = toFiniteNumber(tokens.response);
      if (req !== null || res !== null) return (req ?? 0) + (res ?? 0);
      return null;
    };

    return normalizedOperations.filter((operation) => {
      if (!operation) return false;

      if (filters.status && Array.isArray(filters.status) && filters.status.length > 0) {
        const statusValue = operation.status != null ? String(operation.status) : '';
        if (!filters.status.includes(statusValue)) return false;
      }

      if (filters.method && Array.isArray(filters.method) && filters.method.length > 0) {
        const methodValue = (operation.method || '').toLowerCase();
        const selectedMethods = filters.method.map((method) => String(method).toLowerCase());
        if (!selectedMethods.includes(methodValue)) return false;
      }

      if (filters.path) {
        const pathValue = operation.path || operation.url || '';
        if (!pathValue.toLowerCase().includes(String(filters.path).toLowerCase())) return false;
      }

      if (hasTraceFilterValue(filters.durationMin)) {
        if (!Number.isFinite(operation.duration)) return false;
        if (Number(operation.duration) < Number(filters.durationMin)) return false;
      }

      if (hasTraceFilterValue(filters.durationMax)) {
        if (!Number.isFinite(operation.duration)) return false;
        if (Number(operation.duration) > Number(filters.durationMax)) return false;
      }

      if (hasTraceFilterValue(filters.tokenMin)) {
        const total = getTokenTotal(operation);
        if (total === null) return false;
        if (total < Number(filters.tokenMin)) return false;
      }

      if (hasTraceFilterValue(filters.tokenMax)) {
        const total = getTokenTotal(operation);
        if (total === null) return false;
        if (total > Number(filters.tokenMax)) return false;
      }

      if (filters.host && Array.isArray(filters.host) && filters.host.length > 0) {
        const hostValue = (operation.host || '').toLowerCase();
        const selectedHosts = filters.host.map((host) => String(host).toLowerCase());
        if (!selectedHosts.some((host) => hostValue.includes(host))) return false;
      }

      if (filters.tags && !matchesTags(operation.tags, filters.tags)) return false;

      const rawMeta = operation.raw?.meta || {};
      const traceMeta = rawMeta.trace || {};
      const mcpMeta = rawMeta.mcp || traceMeta.mcp || operation.meta?.mcp || null;
      const mcpCategory = mcpMeta?.category || '';
      const mcpMethod = mcpMeta?.method || '';
      const mcpName = mcpMeta?.name || '';

      if (filters.mcpCategory && !matchesMcpFilter(mcpCategory, filters.mcpCategory)) return false;
      if (filters.mcpMethod && !matchesMcpFilter(mcpMethod, filters.mcpMethod)) return false;

      if (filters.mcpTool && filters.mcpTool.length > 0) {
        if (!matchesMcpFilter(mcpCategory === 'tool' ? mcpName : '', filters.mcpTool)) return false;
      }
      if (filters.mcpResource && filters.mcpResource.length > 0) {
        if (!matchesMcpFilter(mcpCategory === 'resource' ? mcpName : '', filters.mcpResource)) {
          return false;
        }
      }
      if (filters.mcpPrompt && filters.mcpPrompt.length > 0) {
        if (!matchesMcpFilter(mcpCategory === 'prompt' ? mcpName : '', filters.mcpPrompt)) {
          return false;
        }
      }

      return true;
    });
  }, [normalizedOperations, filters]);

  const allGroups = useMemo(() => {
    if (!filteredOperations.length) return [];
    const bucket = new Map();

    filteredOperations.forEach((operation, index) => {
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
  }, [filteredOperations]);

  const groups = allGroups;

  const isRefreshingTrace = isTraceDetailLoading || isTraceListLoading;

  const handleRefresh = () => {
    refreshTraceList();
    refreshTraceDetail();
  };

  const handleExportTrace = async () => {
    if (!selectedTraceId || !client?.traces?.get || isExportingTrace) return;

    setIsExportingTrace(true);
    try {
      const pageSize = 200;
      const firstPage = await client.traces.get(selectedTraceId, { page: 1, limit: pageSize });
      const firstOperations = Array.isArray(firstPage?.operations) ? firstPage.operations : [];
      const reportedLimit = Number(firstPage?.meta?.limit) || pageSize;
      const totalValue =
        firstPage?.meta?.total ??
        firstPage?.trace?.operation_count ??
        traceSummary?.operation_count ??
        firstOperations.length;
      const reportedTotal = Number.isFinite(Number(totalValue))
        ? Number(totalValue)
        : firstOperations.length;
      const totalPages =
        Number(firstPage?.meta?.total_pages) ||
        Math.max(1, Math.ceil(reportedTotal / reportedLimit));
      const operations = [...firstOperations];
      for (let page = 2; page <= totalPages; page += 5) {
        const pagesToFetch = Math.min(5, totalPages - page + 1);
        const remainingPages = await Promise.all(
          Array.from({ length: pagesToFetch }, (_, index) =>
            client.traces.get(selectedTraceId, { page: page + index, limit: pageSize })
          )
        );
        operations.push(
          ...remainingPages.flatMap((result) =>
            Array.isArray(result?.operations) ? result.operations : []
          )
        );
      }
      const json = JSON.stringify({ trace: firstPage?.trace || traceSummary, operations }, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const safeTraceId = String(selectedTraceId).replace(/[^a-zA-Z0-9._-]/g, '_');
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `inspectr_trace_${safeTraceId}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setToast?.({ message: 'Trace JSON exported', type: 'success' });
    } catch (error) {
      console.error('[Inspectr] Failed to export trace JSON:', error);
      setToast?.({
        message: 'Trace export failed',
        subMessage: error?.message || 'Could not export this trace.',
        type: 'error'
      });
    } finally {
      setIsExportingTrace(false);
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
    if (!filteredOperations.length) return;

    if (
      selectedOperationId &&
      filteredOperations.some((operation) => toId(operation.id) === selectedOperationId)
    ) {
      return;
    }

    const fallbackOperationId = toId(filteredOperations[0]?.id);
    if (fallbackOperationId && fallbackOperationId !== selectedOperationId) {
      setSelectedOperationId(fallbackOperationId);
    }
  }, [filteredOperations, selectedOperationId, setSelectedOperationId]);

  const selectedFilteredOperation = useMemo(() => {
    if (!selectedOperationId) return null;
    return (
      filteredOperations.find((operation) => toId(operation.id) === selectedOperationId) || null
    );
  }, [filteredOperations, selectedOperationId]);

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

  const operationCount = filteredOperations.length;
  const totalOperationCount =
    toFiniteNumber(
      traceDetailMeta?.total ?? traceSummary?.operation_count ?? normalizedOperations.length
    ) ?? normalizedOperations.length;
  const activeFiltersCount = countTraceFilters(filters);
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
          onExport={handleExportTrace}
          isExporting={isExportingTrace}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshingTrace}
          hasError={!!traceDetailError}
          traceSources={traceSources}
          onOpenFilters={() => setIsFilterPanelOpen(true)}
          activeFiltersCount={activeFiltersCount}
          isFiltersOpen={isFilterPanelOpen}
        />

        <div className="trace-overview-body">
          <TraceMetadata
            traceSummary={traceSummary}
            traceDurationMs={
              normalizedOperations.length
                ? Math.max(traceDurationMs ?? 0, timeline.duration)
                : traceDurationMs
            }
            traceDetailMeta={traceDetailMeta}
            traceListMeta={traceListMeta}
            isTraceDetailLoading={isTraceDetailLoading}
            operationCount={operationCount}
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
                No operations recorded for this trace.
              </Card>
            )}
          </div>
        </div>
        <ListPagination
          meta={traceDetailMeta}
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
        setFilters={setFilters}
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
        totalCount={operationCount}
      />
    </div>
  );
}
