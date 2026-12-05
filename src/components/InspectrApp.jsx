// src/components/InspectrApp.jsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import RequestList from './operations/RequestList';
import RequestDetailsPanel from './operations/RequestDetailsPanel';
import SettingsPanel from './operations/SettingsPanel';
import useInspectrRouter from '../hooks/useInspectrRouter.jsx';
import useInspectrStorage from '../hooks/useInspectrStorage.jsx';
import useSessionStorage from '../hooks/useSessionStorage.jsx';
import { useInspectr } from '../context/InspectrContext';
import { parseHash } from '../hooks/useHashRouter.jsx';
import { normalizeTimestamp, isTimestampAfter } from '../utils/timestampUtils.js';
import { resolveNamespacedStorageKey } from '../utils/storageAdapter.js';

const toId = (value) => (value == null ? null : String(value));
const FILTER_STORAGE_KEY = 'requestFilters';
const DEFAULT_FILTERS = Object.freeze({});
const SESSION_FILTER_OPTIONS = Object.freeze({ resetOnReload: true });

const InspectrApp = ({
  route = { slug: 'inspectr' },
  showConnectionPanel = true,
  pageSize: pageSizeProp = 100,
  fillContainer = false
}) => {
  // Get all the shared state from context
  const { toast, setToast, client, eventDB, featureConfig, mode, namespace } = useInspectr();
  const actionFlags = featureConfig?.actions || {};
  const allowDelete = actionFlags.allowDelete !== false;

  const { syncOperations: connectionSync, setLastEventId: setConnectionLastEventId } =
    useInspectr();

  const pageSize = pageSizeProp;
  const LEFT_PANEL_WIDTH = 33;

  const [page, setPage] = useState(1);
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);
  const [isNarrowViewport, setIsNarrowViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 900px)').matches : false
  );
  const panelLayoutRef = useRef(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [leftPanelWidthValue, setLeftPanelWidthValue] = useInspectrStorage(
    'leftPanelWidth',
    LEFT_PANEL_WIDTH
  );
  const [, setLastSeenAt] = useInspectrStorage('inspectrLastSeenAt', null);
  const leftPanelWidth = parseFloat(leftPanelWidthValue || LEFT_PANEL_WIDTH);
  const isResizingRef = useRef(false);

  useEffect(() => {
    const layout = panelLayoutRef.current;
    if (!layout) return undefined;

    const updateViewport = () => {
      const isNarrow = layout.getBoundingClientRect().width <= 900;
      setIsNarrowViewport(isNarrow);
      if (isNarrow) setIsMobileDetailOpen(false);
    };

    const observer = new ResizeObserver(updateViewport);
    observer.observe(layout);
    updateViewport();
    return () => observer.disconnect();
  }, []);

  const [persistSortValue, setPersistSortValue] = useInspectrStorage(
    'persistSortOnReload',
    'false'
  );
  const persistSort = persistSortValue === 'true';
  const sessionStorageKeyPrefix = useMemo(
    () => (mode === 'embedded' ? `${resolveNamespacedStorageKey(namespace, 'session:')}` : ''),
    [mode, namespace]
  );
  const [sortField, setSortField] = useSessionStorage('requestSortField', 'time', {
    resetOnReload: !persistSort,
    keyPrefix: sessionStorageKeyPrefix
  });
  const [sortDirection, setSortDirection] = useSessionStorage('requestSortDirection', 'desc', {
    resetOnReload: !persistSort,
    keyPrefix: sessionStorageKeyPrefix
  });
  const [persistFiltersValue, setPersistFiltersValue] = useInspectrStorage(
    'persistFiltersOnReload',
    'false'
  );
  const persistFilters = persistFiltersValue === 'true';
  const [filters, setFilters] = useSessionStorage(FILTER_STORAGE_KEY, DEFAULT_FILTERS, {
    resetOnReload: !persistFilters,
    keyPrefix: sessionStorageKeyPrefix
  });
  const hasAppliedRouteParams = useRef(false);
  const parseListParam = (value) =>
    String(value)
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);

  useEffect(() => {
    const params = route?.params || {};
    const {
      status,
      method,
      path,
      host,
      tags,
      tag,
      durationMin,
      durationMax,
      from,
      to,
      start,
      end,
      range,
      timestampRange,
      sortField: sortFieldParam,
      sortDirection: sortDirectionParam,
      page: pageParam
    } = params;

    const hasFilterParams =
      status !== undefined ||
      method !== undefined ||
      path !== undefined ||
      host !== undefined ||
      tags !== undefined ||
      tag !== undefined ||
      durationMin !== undefined ||
      durationMax !== undefined ||
      from !== undefined ||
      to !== undefined ||
      start !== undefined ||
      end !== undefined ||
      range !== undefined ||
      timestampRange !== undefined;

    if (hasFilterParams) {
      const nextFilters = {};
      if (status !== undefined) nextFilters.status = parseListParam(status);
      if (method !== undefined) nextFilters.method = parseListParam(method);
      if (path) nextFilters.path = path;
      if (host) nextFilters.host = host;
      if (durationMin !== undefined) nextFilters.durationMin = durationMin;
      if (durationMax !== undefined) nextFilters.durationMax = durationMax;
      const rangeValue = range || timestampRange;
      if (rangeValue) {
        nextFilters.timestampRange = rangeValue;
      } else if (from || to || start || end) {
        nextFilters.timestampRange = {
          start: from || start,
          end: to || end
        };
      }
      const tagsValue = tags ?? tag;
      if (tagsValue !== undefined) nextFilters.tags = parseListParam(tagsValue);
      setFilters(nextFilters);
      hasAppliedRouteParams.current = true;
    } else if (hasAppliedRouteParams.current) {
      setFilters(DEFAULT_FILTERS);
      hasAppliedRouteParams.current = false;
    }

    if (sortFieldParam) {
      setSortField(sortFieldParam);
    }
    if (sortDirectionParam === 'asc' || sortDirectionParam === 'desc') {
      setSortDirection(sortDirectionParam);
    }
    if (pageParam) {
      const nextPage = Number.parseInt(pageParam, 10);
      if (Number.isFinite(nextPage) && nextPage > 0) {
        setPage(nextPage);
      }
    }
  }, [route?.params, setFilters]);

  // Live query: get the events for the current page.
  const operationQuery = useLiveQuery(
    async () => {
      try {
        return await eventDB.queryEvents({
          filters,
          sort: { field: sortField, order: sortDirection },
          page,
          pageSize
        });
      } catch (error) {
        return { results: [], totalCount: 0, error };
      }
    },
    [eventDB, filters, sortField, sortDirection, page],
    null,
    { throttle: 100 }
  );
  const isOperationsLoading = operationQuery === null;
  const { results: operations = [], totalCount = 0, error: operationsError } = operationQuery || {};

  const tagOptions =
    useLiveQuery(() => eventDB.getAllTagOptions(), [eventDB], [], { throttle: 300 }) || [];
  const mcpToolOptions =
    useLiveQuery(() => eventDB.getAllMcpToolOptions(), [eventDB], [], { throttle: 300 }) || [];
  const mcpResourceOptions =
    useLiveQuery(() => eventDB.getAllMcpResourceOptions(), [eventDB], [], { throttle: 300 }) || [];
  const mcpPromptOptions =
    useLiveQuery(() => eventDB.getAllMcpPromptOptions(), [eventDB], [], { throttle: 300 }) || [];
  const mcpCategoryOptions =
    useLiveQuery(() => eventDB.getAllMcpCategoryOptions(), [eventDB], [], { throttle: 300 }) || [];
  const mcpMethodOptions =
    useLiveQuery(() => eventDB.getAllMcpMethodOptions(), [eventDB], [], { throttle: 300 }) || [];

  // Count unread events newer than lastSeenAt
  const latestEventTime =
    useLiveQuery(async () => {
      try {
        const last = await eventDB.db.events.orderBy('time').last();
        return last?.time || null;
      } catch (error) {
        return null;
      }
    }, [eventDB]) || null;

  const routeSlug = route?.slug || null;
  const isInspectrRoute = routeSlug === 'inspectr';

  // When the Inspectr tab is active, mark all as seen up to the latest event
  useEffect(() => {
    if (!isInspectrRoute) {
      return;
    }
    const normalizedLatest = normalizeTimestamp(latestEventTime);
    if (!normalizedLatest) {
      return;
    }
    setLastSeenAt((prev) => {
      const normalizedPrev = normalizeTimestamp(prev);
      const shouldUpdate = !normalizedPrev || isTimestampAfter(normalizedLatest, normalizedPrev);
      return shouldUpdate ? normalizedLatest : normalizedPrev;
    });
  }, [isInspectrRoute, latestEventTime, setLastSeenAt]);

  // Paginate
  const totalPages = totalCount ? Math.ceil(totalCount / pageSize) : 1;

  // now hook in deep-linking
  const {
    selectedOperation,
    currentTab,
    handleSelect,
    handleTabChange,
    clearSelection,
    syncSelectedOperation
  } = useInspectrRouter(operations);

  useEffect(() => {
    if (!selectedOperation) setIsMobileDetailOpen(false);
  }, [selectedOperation]);

  const syncOperations = () => {
    setIsSyncing(true);
    // Delegate sync to persistent connection provider
    connectionSync();
    // Set a timeout to normalize the syncing state
    setTimeout(() => setIsSyncing(false), 2500);
  };

  // Ensure selection stays in sync with the available operations
  useEffect(() => {
    if (isOperationsLoading || !operations) return;

    const currentMatch =
      selectedOperation && operations.find((op) => toId(op.id) === toId(selectedOperation.id));

    if (currentMatch) {
      if (currentMatch !== selectedOperation) {
        syncSelectedOperation(currentMatch);
      }
      return;
    }

    const { slug, operationId } = parseHash();
    const hasRouteSelection = slug === 'inspectr' && operationId;

    if (hasRouteSelection) {
      const match = operations.find((op) => toId(op.id) === operationId);
      if (match) {
        handleSelect(match);
      } else {
        clearSelection();
      }
      return;
    }

    if (selectedOperation) clearSelection();
  }, [isOperationsLoading, operations, selectedOperation, syncSelectedOperation]);

  // Clear all operations.
  const clearOperations = async () => {
    if (!allowDelete) return;
    clearSelection();

    try {
      // Clear operations locally
      await eventDB.clearEvents();

      // Clear operations from Inspectr
      await deleteAllOperationsApi();

      // Unset lastEventId (via connection context)
      setConnectionLastEventId('');
    } catch (err) {
      console.error('Error clearing all operations:', err);
    }
  };

  // Clear only the operations matching the active filters.
  const clearFilteredOperations = async () => {
    if (!allowDelete) return;
    try {
      // Query all filtered operations using a very high pageSize.
      const filteredOperations = await eventDB.queryEvents({
        filters,
        sort: { field: 'time', order: 'desc' },
        page: 1,
        pageSize: Number.MAX_SAFE_INTEGER
      });
      await Promise.all(
        filteredOperations.map(async (record) => {
          // Delete operation from local Dexie DB.
          await eventDB.deleteEvent(record.id);
          // Delete operation from the API.
          await deleteOperationApi(record.operation_id);
        })
      );
      if (
        selectedOperation &&
        filteredOperations.some((record) => toId(record.id) === toId(selectedOperation.id))
      ) {
        clearSelection();
      }
    } catch (error) {
      console.error('Error clearing filtered operations:', error);
    }
  };

  // Remove a single request.
  const removeOperation = async (opId) => {
    if (!allowDelete) return;
    const isCurrentlySelected = selectedOperation && toId(selectedOperation.id) === toId(opId);
    const operation = await eventDB.getEvent(opId);

    try {
      // Clear operation locally
      await eventDB.deleteEvent(opId);

      // Delete operation from Inspectr via API
      await deleteOperationApi(operation.operation_id);

      // Reset selection if the deleted operation was selected
      if (isCurrentlySelected) {
        clearSelection();

        // Get the updated list of operations to select a new one
        const updatedOperations = await eventDB.queryEvents({
          sort: { field: sortField, order: sortDirection },
          filters,
          page,
          pageSize
        });

        // Select the first operation if available
        if (updatedOperations && updatedOperations.length > 0) {
          handleSelect(updatedOperations[0]);
        }
      }
    } catch (err) {
      console.error('Error during operation removal:', err);
    }
  };

  /**
   * Inspectr API methods
   */
  // Delete all operations via REST API
  const deleteAllOperationsApi = async () => {
    try {
      await client.operations.deleteAll();
    } catch (error) {
      console.error('Error deleting all operations:', error);
      setToast({
        message: 'Error deleting all operations',
        subMessage: error.message,
        type: 'error'
      });
    }
  };

  // Delete a single operation via REST API
  const deleteOperationApi = async (id) => {
    try {
      await client.operations.delete(id);
    } catch (error) {
      console.error(`Error deleting operation ${id}:`, error);
      setToast({
        message: 'Error deleting operation',
        subMessage: error.message,
        type: 'error'
      });
    }
  };

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizingRef.current) return;
      const newWidth = (e.clientX / window.innerWidth) * 100;
      if (newWidth > 10 && newWidth < 90) {
        setLeftPanelWidthValue(String(newWidth));
      }
    };
    const stopResizing = () => {
      isResizingRef.current = false;
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopResizing);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [setLeftPanelWidthValue]);

  const startResizing = () => {
    isResizingRef.current = true;
  };

  const selectOperation = (operation) => {
    handleSelect(operation);
    if (isNarrowViewport) setIsMobileDetailOpen(true);
  };

  return (
    <div
      className={`flex min-h-0 flex-col bg-white dark:bg-dark-inspectr-background ${fillContainer ? 'h-full flex-1' : 'h-screen'}`}
      style={fillContainer ? undefined : { maxHeight: 'calc(100vh - 64px)' }}
    >
      <div ref={panelLayoutRef} className="flex min-h-0 grow [container-type:inline-size]">
        {/* Left Panel */}
        <div
          className={`h-full w-full min-w-0 overflow-y-auto [@container(min-width:901px)]:w-[var(--request-list-width)] [@container(min-width:901px)]:min-w-80 [@container(min-width:901px)]:shrink-0 ${isMobileDetailOpen ? '[@container(max-width:900px)]:hidden' : ''}`}
          style={{ '--request-list-width': `${leftPanelWidth}%` }}
        >
          <RequestList
            operations={operations || []}
            loading={isOperationsLoading}
            error={operationsError}
            onSelect={selectOperation}
            onRemove={removeOperation}
            clearOperations={clearOperations}
            clearFilteredOperations={clearFilteredOperations}
            allowDeleteActions={allowDelete}
            selectedOperation={selectedOperation}
            currentPage={page}
            totalPages={totalPages}
            totalCount={totalCount || 0}
            onPageChange={setPage}
            sortField={sortField}
            sortDirection={sortDirection}
            filters={filters}
            setSortField={setSortField}
            setSortDirection={setSortDirection}
            setFilters={setFilters}
            syncOperations={syncOperations}
            isSyncing={isSyncing}
            tagOptions={tagOptions}
            mcpToolOptions={mcpToolOptions}
            mcpResourceOptions={mcpResourceOptions}
            mcpPromptOptions={mcpPromptOptions}
            mcpCategoryOptions={mcpCategoryOptions}
            mcpMethodOptions={mcpMethodOptions}
            persistFilters={persistFilters}
            onPersistFiltersChange={setPersistFiltersValue}
            persistSort={persistSort}
            onPersistSortChange={setPersistSortValue}
          />
        </div>
        <div
          className="relative hidden w-px shrink-0 cursor-col-resize bg-gray-300 dark:bg-dark-inspectr-border [@container(min-width:901px)]:block"
          onMouseDown={startResizing}
        >
          <button
            type="button"
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center px-0 py-2 rounded-md border border-gray-300 bg-white/80 backdrop-blur-sm shadow-xs cursor-col-resize dark:border-dark-inspectr-border dark:bg-dark-inspectr-background/80"
            title="Drag to resize. Double-click to reset."
            aria-label="Resize panels"
            onMouseDown={(e) => {
              e.preventDefault();
              startResizing();
            }}
            onDoubleClick={(e) => {
              e.preventDefault();
              setLeftPanelWidthValue(LEFT_PANEL_WIDTH);
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-4 h-4 text-gray-600 dark:text-gray-400"
              aria-hidden
            >
              <path d="M8.5 7C9.32843 7 10 6.32843 10 5.5C10 4.67157 9.32843 4 8.5 4C7.67157 4 7 4.67157 7 5.5C7 6.32843 7.67157 7 8.5 7ZM8.5 13.5C9.32843 13.5 10 12.8284 10 12C10 11.1716 9.32843 10.5 8.5 10.5C7.67157 10.5 7 11.1716 7 12C7 12.8284 7.67157 13.5 8.5 13.5ZM10 18.5C10 19.3284 9.32843 20 8.5 20C7.67157 20 7 19.3284 7 18.5C7 17.6716 7.67157 17 8.5 17C9.32843 17 10 17.6716 10 18.5ZM15.5 7C16.3284 7 17 6.32843 17 5.5C17 4.67157 16.3284 4 15.5 4C14.6716 4 14 4.67157 14 5.5C14 6.32843 14.6716 7 15.5 7ZM17 12C17 12.8284 16.3284 13.5 15.5 13.5C14.6716 13.5 14 12.8284 14 12C14 11.1716 14.6716 10.5 15.5 10.5C16.3284 10.5 17 11.1716 17 12ZM15.5 20C16.3284 20 17 19.3284 17 18.5C17 17.6716 16.3284 17 15.5 17C14.6716 17 14 17.6716 14 18.5C14 19.3284 14.6716 20 15.5 20Z" />
            </svg>
          </button>
        </div>

        {/* Right Panel */}
        <div
          className={`flex h-full min-w-0 flex-1 flex-col overflow-y-auto bg-white p-4 text-inspectr-content-strong dark:bg-dark-inspectr-background dark:text-dark-inspectr-content-strong ${isMobileDetailOpen ? '' : 'hidden [@container(min-width:901px)]:flex'} [@container(min-width:901px)]:flex`}
        >
          {isMobileDetailOpen && selectedOperation ? (
            <button
              type="button"
              className="mb-3 ml-1 mt-1 inline-flex h-8 w-fit items-center gap-2 rounded-md px-2 text-ui text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@container(min-width:901px)]:hidden"
              onClick={() => setIsMobileDetailOpen(false)}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
              Back to operations
            </button>
          ) : null}
          <div className="flex min-h-0 flex-1 flex-col">
            <RequestDetailsPanel
              operation={selectedOperation}
              currentTab={currentTab}
              setCurrentTab={handleTabChange}
            />
          </div>
        </div>
      </div>
      {/* Bottom Panel (standalone only) */}
      {mode !== 'embedded' && showConnectionPanel ? <SettingsPanel /> : null}
    </div>
  );
};

export default InspectrApp;
