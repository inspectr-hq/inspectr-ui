// src/components/operations/RequestList.jsx
import React, { useEffect, useRef, useState } from 'react';
import useInspectrStorage from '../../hooks/useInspectrStorage.jsx';
import RequestListItem from './RequestListItem';
import RequestListSidePanel from './RequestListSidePanel';
import ListPagination from '../ListPagination.jsx';
import DialogConfirmClear from '../DialogConfirmClear.jsx';
import DividerText from '../DividerText.jsx';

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
  const showQueryParams = showQueryParamsValue === 'true';

  // Calculate the number of active filters.
  const activeFiltersCount = Object.entries(filters || {}).reduce((count, [key, value]) => {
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
    <div className="flex flex-col h-full relative">
      <div className="flex min-h-12 items-center justify-between border-b border-border px-3 [container-type:inline-size] [container-name:requestHeader]">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="truncate font-sans text-ui font-semibold text-foreground">Operations</h2>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label={activeFiltersCount ? `Filters, ${activeFiltersCount} active` : 'Filters'}
            title="Filters and sorting"
            className={`relative inline-flex size-8 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${activeFiltersCount ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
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
              <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold leading-none text-primary-foreground">
                {activeFiltersCount}
              </span>
            )}
          </button>
          <button
            type="button"
            aria-label={isSyncing ? 'Syncing operations' : 'Sync operations'}
            title="Sync operations"
            className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait disabled:opacity-50"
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
          {allowDeleteActions && (
            <button
              type="button"
              aria-label="Delete all operations"
              title="Delete all operations"
              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
          )}
        </div>
      </div>

      <ul
        className="min-h-0 grow overflow-y-auto"
        style={{ maxHeight: 'calc(100vh - 40px - 100px - 49px - 64px)' }}
      >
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
      />

      {/* Slide-In Side Panel */}
      <RequestListSidePanel
        isOpen={isSidePanelOpen}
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
          hasFilters={activeFiltersCount > 0}
        />
      ) : null}
    </div>
  );
};

export default RequestList;
