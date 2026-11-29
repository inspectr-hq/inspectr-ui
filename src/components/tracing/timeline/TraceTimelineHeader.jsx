import React from 'react';
import { RiFilter3Line, RiRefreshLine } from '@remixicon/react';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { ProtocolBadge } from '../../ui/operation-labels.jsx';
import '../../../styles/trace-overview.css';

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
        {onOpenFilters && (
          <Button
            type="button"
            variant={activeFiltersCount ? 'secondary' : 'outline'}
            aria-label={`Filter trace operations${activeFiltersCount ? `, ${activeFiltersCount} active` : ''}`}
            aria-haspopup="dialog"
            aria-expanded={isFiltersOpen}
            onClick={onOpenFilters}
          >
            <RiFilter3Line />
            Filters
            {activeFiltersCount > 0 && <Badge variant="secondary">{activeFiltersCount}</Badge>}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={isRefreshing ? 'Refreshing trace' : 'Refresh trace'}
          title="Refresh trace"
          disabled={isRefreshing}
          onClick={onRefresh}
        >
          <RiRefreshLine
            className={isRefreshing ? 'animate-spin motion-reduce:animate-none' : undefined}
          />
        </Button>
        {traceSources?.map((source) =>
          source === 'mcp' ? (
            <ProtocolBadge key={source} kind="mcp">
              mcp
            </ProtocolBadge>
          ) : (
            <Badge key={source} variant="secondary">
              {source}
            </Badge>
          )
        )}
        <Badge variant={hasError ? 'destructive' : 'secondary'}>
          {operationCount} {operationCount === 1 ? 'step' : 'steps'}
        </Badge>
      </div>
    </header>
  );
}
