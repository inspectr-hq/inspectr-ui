import React from 'react';
import { RiDownloadLine, RiLoader4Line, RiRefreshLine, RiRouteLine } from '@remixicon/react';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { ProtocolBadge } from '../../ui/operation-labels.jsx';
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
  onExport,
  isExporting = false,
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
            size="sm"
            aria-label={`Filters${activeFiltersCount ? ` ${activeFiltersCount}` : ''} for trace operations`}
            aria-haspopup="dialog"
            aria-expanded={isFiltersOpen}
            onClick={onOpenFilters}
          >
            <FilterIcon />
            Filters
            {activeFiltersCount > 0 && <Badge variant="secondary">{activeFiltersCount}</Badge>}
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
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={isExporting ? 'Exporting trace as JSON' : 'Export trace as JSON'}
          title="Export trace as JSON"
          disabled={isExporting}
          onClick={onExport}
        >
          {isExporting ? (
            <RiLoader4Line aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
          ) : (
            <RiDownloadLine aria-hidden="true" />
          )}
        </Button>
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
