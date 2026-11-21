import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import {
  Search,
  Filter,
  RefreshCw,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Table2,
  List,
  Braces
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverHeader,
  PopoverTitle
} from '@/components/ui/popover';
import { Field, FieldLabel } from '@/components/ui/field';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell
} from '@/components/ui/table';
import { IconButton, Status, EmptyState } from './patterns';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { operationDay } from '@/operationDates';

function DayMarker({ date }) {
  return (
    <div className="day-marker">
      <Separator />
      <h3>{date ? <time dateTime={date}>{date}</time> : 'Unknown date'}</h3>
      <Separator />
    </div>
  );
}

export function OperationsPane({ model: m, confirm }) {
  const paneRef = useRef(null);
  const [dateColumnSpan, setDateColumnSpan] = useState(6);
  useLayoutEffect(() => {
    const pane = paneRef.current;
    const updateColumns = () => {
      const headings = Array.from(pane.querySelectorAll('.operations-table thead th'));
      if (headings.length) {
        // Hidden timing columns must not leave anonymous columns under the date divider.
        setDateColumnSpan(
          headings.filter((heading) => getComputedStyle(heading).display !== 'none').length
        );
      }
    };
    updateColumns();
    const observer = new ResizeObserver(updateColumns);
    observer.observe(pane);
    return () => observer.disconnect();
  }, [m.view]);
  const startsDay = (op, index) =>
    index === 0 || operationDay(op) !== operationDay(m.visible[index - 1]);
  const path = (op) =>
    op.path + (m.showQuery && op.query.length ? '?' + new URL(op.url).searchParams.toString() : '');
  const deleteRow = (op, e) => {
    e.stopPropagation();
    confirm({
      ids: [op.id],
      title: 'Delete this operation?',
      description: op.method + ' ' + op.path
    });
  };
  return (
    <section
      ref={paneRef}
      className="operations-pane"
      data-testid="operations-pane"
      aria-label="Operations"
    >
      <div className="list-toolbar">
        <div className="search-field">
          <Search />
          <Input
            placeholder="Search requests"
            aria-label="Search requests"
            value={m.search}
            onChange={(e) => m.setSearch(e.target.value)}
          />
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <IconButton
              label="Filter and sort"
              icon={Filter}
              className={cn(m.activeFilters > 0 && 'has-filter')}
            />
          </PopoverTrigger>
          <PopoverContent align="end" className="filter-popover">
            <PopoverHeader>
              <PopoverTitle>Filter and sort</PopoverTitle>
            </PopoverHeader>
            {[
              [
                'protocol',
                'Protocol',
                [
                  ['all', 'All protocols'],
                  ['http', 'HTTP / webhook'],
                  ['mcp', 'MCP'],
                  ['sse', 'SSE']
                ]
              ],
              [
                'method',
                'Method',
                [
                  ['all', 'All methods'],
                  ['GET', 'GET'],
                  ['POST', 'POST']
                ]
              ],
              [
                'status',
                'Status',
                [
                  ['all', 'All statuses'],
                  ['success', 'Successful'],
                  ['error', 'Errors']
                ]
              ],
              [
                'order',
                'Sort by',
                [
                  ['newest', 'Newest first'],
                  ['oldest', 'Oldest first'],
                  ['slowest', 'Slowest first']
                ]
              ]
            ].map(([key, label, options]) => (
              <Field key={key}>
                <FieldLabel htmlFor={'filter-' + key}>{label}</FieldLabel>
                <select
                  id={'filter-' + key}
                  value={m.filters[key]}
                  onChange={(e) => m.updateFilters({ ...m.filters, [key]: e.target.value })}
                >
                  {options.map(([value, title]) => (
                    <option key={value} value={value}>
                      {title}
                    </option>
                  ))}
                </select>
              </Field>
            ))}
          </PopoverContent>
        </Popover>
        <IconButton
          label="Sync operations"
          icon={RefreshCw}
          disabled={m.syncing}
          className={cn(m.syncing && 'is-pending')}
          onClick={m.sync}
        />
        <IconButton
          label={
            m.activeFilters || m.search ? 'Delete filtered operations' : 'Delete all operations'
          }
          icon={Trash2}
          disabled={!m.filtered.length}
          onClick={() =>
            confirm({
              ids: m.filtered.map((op) => op.id),
              title:
                m.activeFilters || m.search
                  ? 'Delete filtered operations?'
                  : 'Delete all operations?',
              description:
                m.filtered.length +
                ' locally captured operations will be removed. You can restore sample data with Sync.'
            })
          }
        />
      </div>
      {(m.activeFilters > 0 || m.search) && (
        <div className="active-filter-actions">
          <Button variant="ghost" size="sm" onClick={m.clearFilters}>
            Clear filters
          </Button>
        </div>
      )}
      <div className="operations-scroll">
        {m.visible.length ? (
          m.view === 'table' ? (
            <Table className="operations-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Path</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {m.visible.map((op, index) => (
                  <Fragment key={op.id}>
                    {startsDay(op, index) && (
                      <TableRow className="day-group-row">
                        <TableCell colSpan={dateColumnSpan}>
                          <DayMarker date={operationDay(op)} />
                        </TableCell>
                      </TableRow>
                    )}
                    <TableRow
                      data-state={m.selectedId === op.id ? 'selected' : undefined}
                      onClick={() => m.select(op)}
                    >
                      <TableCell>
                        <Status value={op.status} />
                      </TableCell>
                      <TableCell>
                        <span className="http-method" data-method={op.method}>
                          {op.method}
                        </span>
                      </TableCell>
                      <TableCell>
                        <button
                          className="row-select"
                          aria-label={'Inspect ' + op.method + ' ' + op.path}
                          aria-current={m.selectedId === op.id ? 'true' : undefined}
                          onClick={() => m.select(op)}
                          title={path(op)}
                        >
                          {path(op)}
                        </button>
                      </TableCell>
                      <TableCell>{op.time}</TableCell>
                      <TableCell>{op.duration} ms</TableCell>
                      <TableCell>
                        <IconButton
                          label={'Delete ' + op.method + ' ' + op.path}
                          className="row-delete"
                          icon={Trash2}
                          variant="ghost"
                          onClick={(e) => deleteRow(op, e)}
                        />
                      </TableCell>
                    </TableRow>
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="operations-list">
              {m.visible.map((op, index) => (
                <Fragment key={op.id}>
                  {startsDay(op, index) && <DayMarker date={operationDay(op)} />}
                  <div className={cn('two-line-row', m.selectedId === op.id && 'selected')}>
                    <button
                      className="list-row-select"
                      aria-label={'Inspect ' + op.method + ' ' + op.path}
                      aria-current={m.selectedId === op.id ? 'true' : undefined}
                      onClick={() => m.select(op)}
                    >
                      <span className="row-primary">
                        <Status value={op.status} />
                        <span className="http-method" data-method={op.method}>
                          {op.method}
                        </span>
                        <span className="list-path">{path(op)}</span>
                      </span>
                      <span className="row-secondary">
                        {op.time}
                        <span>{op.duration} ms</span>
                        <span>{op.protocol.toUpperCase()}</span>
                      </span>
                    </button>
                    <IconButton
                      label={'Delete ' + op.method + ' ' + op.path}
                      className="row-delete"
                      icon={Trash2}
                      variant="ghost"
                      onClick={(e) => deleteRow(op, e)}
                    />
                  </div>
                </Fragment>
              ))}
            </div>
          )
        ) : (
          <EmptyState
            title={m.items.length ? 'No matching operations' : 'No operations yet'}
            description={
              m.items.length
                ? 'Try a different search or clear your filters.'
                : 'Sync to restore a sample capture.'
            }
          />
        )}
      </div>
      <footer className="pagination-footer">
        <nav aria-label="Operations pagination">
          <IconButton
            label="Previous page"
            icon={ChevronLeft}
            disabled={m.page <= 1}
            onClick={() => m.setPage(m.page - 1)}
          />
          {Array.from({ length: m.pageCount }, (_, i) => (
            <Button
              key={i}
              variant="outline"
              size="icon"
              aria-label={'Page ' + (i + 1)}
              aria-current={m.page === i + 1 ? 'page' : undefined}
              onClick={() => m.setPage(i + 1)}
            >
              {i + 1}
            </Button>
          ))}
          <IconButton
            label="Next page"
            icon={ChevronRight}
            disabled={m.page >= m.pageCount}
            onClick={() => m.setPage(m.page + 1)}
          />
        </nav>
        <span className="footer-count">{m.filtered.length} operations</span>
        <div className="footer-view-controls">
          <IconButton
            label={m.showQuery ? 'Hide query parameters' : 'Show query parameters'}
            icon={Braces}
            className="query-display-toggle"
            variant="ghost"
            aria-pressed={m.showQuery}
            onClick={() => m.setShowQuery(!m.showQuery)}
          />
          <ToggleGroup
            type="single"
            value={m.view}
            onValueChange={m.setView}
            spacing={0}
            variant="outline"
            aria-label="Operations presentation"
          >
            {[
              [Table2, 'table', 'Table view'],
              [List, 'list', 'List view']
            ].map(([Icon, value, label]) => (
              <Tooltip key={value}>
                <TooltipTrigger asChild>
                  <ToggleGroupItem value={value} aria-label={label}>
                    <Icon />
                  </ToggleGroupItem>
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            ))}
          </ToggleGroup>
        </div>
      </footer>
    </section>
  );
}
