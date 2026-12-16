import React from 'react';
import {
  RiArrowDownSLine,
  RiFileCopyLine,
  RiDownloadLine,
  RiLoader4Line,
  RiRefreshLine,
  RiRouteLine,
  RiSearchLine
} from '@remixicon/react';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import NotificationBadge from '../../NotificationBadge.jsx';
import { ProtocolBadge } from '../../ui/operation-labels.jsx';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem
} from '../../ui/dropdown-menu.jsx';
import '../../../styles/trace-overview.css';

const FilterIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z" />
  </svg>
);

const TraceIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M10 6h8M12 16h6M3 3v16a2 2 0 0 0 2 2h16M8 11h7" />
  </svg>
);
export default function TraceTimelineHeader({
  operationCount,
  onRefresh,
  onTraceAction,
  pendingAction,
  hasQuery,
  search,
  onSearchChange,
  isRefreshing,
  hasError,
  traceSources,
  onOpenFilters,
  activeFiltersCount = 0,
  isFiltersOpen = false
}) {
  return (
    <header className="trace-overview-heading">
      <h2>
        <TraceIcon />
        Trace timeline
      </h2>
      <div className="trace-overview-actions">
        <label className="flex h-8 w-40 min-w-25 items-center gap-2 rounded-md border border-input bg-muted/40 px-2.5 text-muted-foreground transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
          <RiSearchLine aria-hidden="true" className="size-4 shrink-0" />
          <input
            type="text"
            aria-label="Search trace"
            placeholder="Search trace"
            className="h-full w-full min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 font-sans text-caption text-foreground outline-none placeholder:text-muted-foreground focus:border-0 focus:ring-0 focus:ring-offset-0 focus:shadow-none"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </label>
        {onOpenFilters && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={activeFiltersCount ? 'relative bg-primary/10 text-primary' : 'relative'}
            aria-label={`Filters${activeFiltersCount ? ` ${activeFiltersCount}` : ''} for trace operations`}
            aria-haspopup="dialog"
            aria-expanded={isFiltersOpen}
            onClick={onOpenFilters}
          >
            <FilterIcon />
            Filters
            {activeFiltersCount > 0 && (
              <NotificationBadge
                count={activeFiltersCount}
                color="primary"
                className="absolute -right-1.5 -top-1.5 z-10"
              />
            )}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={isRefreshing ? 'Refreshing trace' : 'Refresh trace'}
          title="Refresh trace"
          disabled={isRefreshing}
          onClick={onRefresh}
        >
          <RiRefreshLine
            aria-hidden="true"
            className={isRefreshing ? 'animate-spin motion-reduce:animate-none' : undefined}
          />
        </Button>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Trace JSON actions"
              disabled={!!pendingAction}
            >
              {pendingAction ? (
                <RiLoader4Line
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
              ) : (
                <RiDownloadLine aria-hidden="true" />
              )}
              <RiArrowDownSLine aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {hasQuery && (
              <>
                <DropdownMenuItem onSelect={() => onTraceAction('export', 'filtered')}>
                  <RiDownloadLine aria-hidden="true" className="size-4" /> Export filtered
                  operations
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onTraceAction('copy', 'filtered')}>
                  <RiFileCopyLine aria-hidden="true" className="size-4" /> Copy filtered operations
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuItem onSelect={() => onTraceAction('export', 'full')}>
              <RiDownloadLine aria-hidden="true" className="size-4" /> Export full trace
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onTraceAction('copy', 'full')}>
              <RiFileCopyLine aria-hidden="true" className="size-4" /> Copy full trace
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {traceSources?.map((source) =>
          source === 'mcp' ? (
            <ProtocolBadge key={source} kind="mcp">
              mcp
            </ProtocolBadge>
          ) : (
            <Badge
              key={source}
              size="toolbar"
              variant={source === 'inspectr-directive' ? 'soft' : 'secondary'}
              tone={source === 'inspectr-directive' ? 'teal' : undefined}
            >
              {source === 'inspectr-directive' && <RiRouteLine aria-hidden="true" />}
              {source}
            </Badge>
          )
        )}
        <Badge size="toolbar" variant={hasError ? 'destructive' : 'secondary'}>
          {operationCount.toLocaleString()} {operationCount === 1 ? 'operation' : 'operations'}
        </Badge>
      </div>
    </header>
  );
}
