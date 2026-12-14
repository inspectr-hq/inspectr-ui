// src/components/operations/RequestList.jsx
import React, { useEffect, useRef, useState } from 'react';
import { RiBracesLine, RiSearchLine } from '@remixicon/react';
import useInspectrStorage from '../../hooks/useInspectrStorage.jsx';
import RequestListItem from './RequestListItem';
import RequestListSidePanel from './RequestListSidePanel';
import ListPagination from '../ListPagination.jsx';
import DialogConfirmClear from '../DialogConfirmClear.jsx';
import DividerText from '../DividerText.jsx';
import { Tooltip } from '../ToolTip.jsx';

const toId = (value) => (value == null ? null : String(value));

const RequestList = ({
  operations,
  loading = false,
  error = null,
  onSelect,
  onRemove,
  clearOperations,
  clearFilteredOperations,
  syncOperations,
  selectedOperation,
  currentPage,
  totalPages,
  totalCount,
  onPageChange,
  sortField,
  sortDirection,
  filters,
  setSortField,
  setSortDirection,
  setFilters,
  isSyncing,
  tagOptions = [],
  mcpToolOptions = [],
  mcpResourceOptions = [],
  mcpPromptOptions = [],
  mcpCategoryOptions = [],
  mcpMethodOptions = [],
  allowDeleteActions = true,
  persistFilters = false,
  onPersistFiltersChange,
  persistSort = false,
  onPersistSortChange
}) => {
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const selectedOperationRef = useRef(null);

  const [showQueryParamsValue, setShowQueryParamsValue] = useInspectrStorage(
    'showQueryParams',
    'false'
  );
  const [viewModeValue, setViewModeValue] = useInspectrStorage('requestHistoryView', 'table');
  const viewMode = viewModeValue === 'list' ? 'list' : 'table';
  const showQueryParams = showQueryParamsValue === 'true';

  // Calculate the number of active filters.
  const activeFiltersCount = Object.entries(filters || {}).reduce((count, [key, value]) => {
    if (key === 'search') return count;
    if (key === 'timestampRange' && typeof value === 'object') {
      if (value.start || value.end) return count + 1;
      return count;
    }
    if (Array.isArray(value)) {
      return value.length > 0 ? count + 1 : count;
    }
    return value ? count + 1 : count;
  }, 0);

  // Determine button background based on active filters.
  const filtersButtonClass =
    activeFiltersCount > 0 ? 'bg-green-500 text-white' : 'bg-blue-500 text-white';

  const formatGroupDate = (timestamp) => {
    const date = new Date(timestamp);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${year}-${month}-${day}`;
  };

  // Group operations by date.
  const groupOperationsByDate = (ops) => {
    return ops.reduce((groups, op) => {
      const timestamp = op?.time || op?.request?.timestamp;
      const groupKey = timestamp ? formatGroupDate(timestamp) : 'N/A';
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(op);
      return groups;
    }, {});
  };

  const groupedOperations = groupOperationsByDate(operations);

  const selectedOperationId = selectedOperation?.id ?? null;

  // Auto-scroll to selected operation
  useEffect(() => {
    if (!selectedOperationId || !selectedOperationRef.current) return;

    // Use a small timeout to allow the DOM to update
    const timeoutId = setTimeout(() => {
      if (selectedOperationRef.current) {
        selectedOperationRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest'
        });
      }
    }, 150);

    return () => clearTimeout(timeoutId);
  }, [selectedOperationId]);

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <div className="shrink-0 px-4 pb-2 pt-4">
        <div className="flex min-w-0 items-center gap-2">
          <label className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-input bg-muted/40 px-2.5 text-muted-foreground transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
            <RiSearchLine aria-hidden="true" className="size-4 shrink-0" />
            <input
              type="text"
              value={filters?.search || ''}
              aria-label="Search requests"
              placeholder="Search requests"
              className="h-full w-full min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 font-sans text-caption text-foreground outline-none placeholder:text-muted-foreground focus:border-0 focus:ring-0 focus:ring-offset-0 focus:shadow-none"
              onChange={(event) => {
                const search = event.target.value;
                setFilters((current) => ({ ...current, search }));
                onPageChange?.(1);
              }}
            />
          </label>
          <Tooltip content="Filters and sorting" side="top" sideOffset={4} asChild>
            <button
              type="button"
              aria-label={activeFiltersCount ? `Filters, ${activeFiltersCount} active` : 'Filters'}
              className={`relative inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-input bg-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${activeFiltersCount ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
              onClick={() => setIsSidePanelOpen(true)}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.7"
                stroke="currentColor"
                className="size-4"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 0 1-.659 1.591l-5.432 5.432a2.25 2.25 0 0 0-.659 1.591v2.927a2.25 2.25 0 0 1-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 0 0-.659-1.591L3.659 7.409A2.25 2.25 0 0 1 3 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0 1 12 3Z"
                />
              </svg>
              {activeFiltersCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 z-10 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold leading-none text-primary-foreground ring-2 ring-background">
                  {activeFiltersCount}
                </span>
              )}
            </button>
          </Tooltip>
          <Tooltip
            content={isSyncing ? 'Syncing operations' : 'Sync operations'}
            side="top"
            sideOffset={4}
            asChild
          >
            <button
              type="button"
              aria-label={isSyncing ? 'Syncing operations' : 'Sync operations'}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-input bg-background text-primary/80 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait disabled:opacity-50"
              onClick={syncOperations}
              disabled={isSyncing}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.7"
                stroke="currentColor"
                className={`size-4 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.0228 9.34841H21.0154M21.0154 9.34841V4.3558M21.0154 9.34841L17.8342 6.1655C16.8437 5.17312 15.5866 4.4202 14.1349 4.03121C9.73377 2.85194 5.21 5.46374 4.03073 9.86484M7.97677 14.6517H2.98413M2.98413 14.6517V19.6444M2.98413 14.6517L6.16502 17.8347C7.15555 18.8271 8.41261 19.589 9.86436 19.969C14.2654 21.1483 18.7892 18.5364 19.9685 14.1353"
                />
              </svg>
            </button>
          </Tooltip>
          {allowDeleteActions && (
            <Tooltip content="Delete all operations" side="top" sideOffset={4} asChild>
              <button
                type="button"
                aria-label="Delete all operations"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-input bg-background text-destructive/80 transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => setIsDialogOpen(true)}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.7"
                  stroke="currentColor"
                  className="size-4"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.668 0 0 0-7.5 0"
                  />
                </svg>
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      {(filters?.search || activeFiltersCount > 0) && (
        <div className="flex h-7 shrink-0 items-center justify-between border-b border-border px-3 text-micro text-muted-foreground">
          <span>
            {filters?.search
              ? `Searching “${filters.search}”`
              : `${activeFiltersCount} active filters`}
          </span>
          <button
            type="button"
            className="rounded px-1.5 py-0.5 font-medium text-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => {
              setFilters({});
              onPageChange?.(1);
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      {viewMode === 'table' && (
        <div className="flex h-8 shrink-0 items-center gap-2 border-b border-border bg-section-surface px-4 font-sans text-[12px] leading-[1.4286] font-semibold text-secondary-foreground [container-type:inline-size] [container-name:requestlist]">
          <span className="w-12 text-center">Status</span>
          <span className="w-12 text-center">Method</span>
          <span className="min-w-0 flex-1">Path</span>
          <span className="hidden w-[72px] text-center [@container(min-width:520px)]:block">
            Time
          </span>
          <span className="hidden w-[72px] text-center [@container(min-width:360px)]:block">
            Duration
          </span>
          <span className="w-4" />
        </div>
      )}
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {loading ? (
          <li
            className="flex items-center justify-center h-full text-sm text-gray-500 dark:text-gray-400"
            role="status"
          >
            Loading request history…
          </li>
        ) : error ? (
          <li
            className="flex items-center justify-center h-full px-4 text-center text-sm text-red-600 dark:text-red-400"
            role="alert"
          >
            Could not load request history: {error.message || 'Unexpected error'}
          </li>
        ) : operations.length === 0 ? (
          <li className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400 text-2xl">
            No operations
          </li>
        ) : (
          Object.entries(groupedOperations).map(([date, ops]) => (
            <React.Fragment key={date}>
              <li>
                <DividerText text={date} align={'center'} />
              </li>
              {ops.map((op, index) => {
                const opId = op.id || index;
                return (
                  <RequestListItem
                    key={opId}
                    opId={opId}
                    operation={op}
                    onSelect={onSelect}
                    onRemove={allowDeleteActions ? onRemove : undefined}
                    selected={selectedOperation && toId(selectedOperation.id) === toId(opId)}
                    showQueryParams={showQueryParams}
                    viewMode={viewMode}
                    selectedOperationRef={selectedOperationRef}
                  />
                );
              })}
            </React.Fragment>
          ))
        )}
      </ul>

      {/* Pagination */}
      <ListPagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
        compact
        footerControls={
          <>
            <span className="hidden min-w-0 flex-1 truncate text-center text-micro text-muted-foreground sm:block">
              {totalCount} {totalCount === 1 ? 'operation' : 'operations'}
            </span>
            <div className="ml-auto flex shrink-0 items-center gap-1" aria-label="Operation view">
              <Tooltip
                content={showQueryParams ? 'Hide query parameters' : 'Show query parameters'}
                side="top"
                sideOffset={4}
                asChild
              >
                <button
                  type="button"
                  aria-label={showQueryParams ? 'Hide query parameters' : 'Show query parameters'}
                  aria-pressed={showQueryParams}
                  className={`inline-flex size-7 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${showQueryParams ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                  onClick={() => setShowQueryParamsValue(showQueryParams ? 'false' : 'true')}
                >
                  <RiBracesLine aria-hidden="true" className="size-4" />
                </button>
              </Tooltip>
              <Tooltip content="Table view" side="top" sideOffset={4} asChild>
                <button
                  type="button"
                  aria-label="Table view"
                  aria-pressed={viewMode === 'table'}
                  className={`inline-flex size-7 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${viewMode === 'table' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                  onClick={() => setViewModeValue('table')}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="size-4"
                  >
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <path d="M3 10h18M9 10v10M16 10v10" />
                  </svg>
                </button>
              </Tooltip>
              <Tooltip content="List view" side="top" sideOffset={4} asChild>
                <button
                  type="button"
                  aria-label="List view"
                  aria-pressed={viewMode === 'list'}
                  className={`inline-flex size-7 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${viewMode === 'list' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                  onClick={() => setViewModeValue('list')}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="size-4"
                  >
                    <path d="M9 6h12M9 12h12M9 18h12" />
                    <circle cx="4" cy="6" r=".7" fill="currentColor" />
                    <circle cx="4" cy="12" r=".7" fill="currentColor" />
                    <circle cx="4" cy="18" r=".7" fill="currentColor" />
                  </svg>
                </button>
              </Tooltip>
            </div>
          </>
        }
      />

      {/* Slide-In Side Panel */}
      <RequestListSidePanel
        isOpen={isSidePanelOpen}
        totalCount={totalCount}
        activeFiltersCount={activeFiltersCount}
        onClose={() => setIsSidePanelOpen(false)}
        sortField={sortField}
        sortDirection={sortDirection}
        filters={filters}
        setSortField={setSortField}
        setSortDirection={setSortDirection}
        setFilters={setFilters}
        tagOptions={tagOptions}
        mcpToolOptions={mcpToolOptions}
        mcpResourceOptions={mcpResourceOptions}
        mcpPromptOptions={mcpPromptOptions}
        mcpCategoryOptions={mcpCategoryOptions}
        mcpMethodOptions={mcpMethodOptions}
        persistFilters={persistFilters}
        onPersistFiltersChange={onPersistFiltersChange}
        persistSort={persistSort}
        onPersistSortChange={onPersistSortChange}
      />

      {/* Clear All Dialog */}
      {allowDeleteActions ? (
        <DialogConfirmClear
          open={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          onConfirmAll={clearOperations}
          onConfirmFiltered={clearFilteredOperations}
          hasFilters={activeFiltersCount > 0 || Boolean(filters?.search)}
        />
      ) : null}
    </div>
  );
};

export default RequestList;
