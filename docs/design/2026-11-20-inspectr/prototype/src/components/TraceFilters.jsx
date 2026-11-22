import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription
} from '@/components/ui/sheet';
import { Field, FieldGroup, FieldSet, FieldLegend, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { emptyTraceFilters } from '@/traceFixtures';

export function TraceFilters({ trigger, operations, filters, setFilters, keep, setKeep }) {
  const update = (key, value) => setFilters({ ...filters, [key]: value });
  const options = (get) => [...new Set(operations.flatMap(get).filter(Boolean))].sort();
  const select = (key, label, values) => (
    <Field key={key}>
      <FieldLabel htmlFor={'trace-filter-' + key}>{label}</FieldLabel>
      <select
        id={'trace-filter-' + key}
        value={filters[key]}
        onChange={(event) => update(key, event.target.value)}
      >
        <option value="all">All</option>
        {values.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </Field>
  );
  const range = (prefix, label) => (
    <Field key={prefix}>
      <FieldLabel>{label}</FieldLabel>
      <div className="trace-filter-range">
        {['min', 'max'].map((bound) => (
          <Input
            key={bound}
            type="number"
            min="0"
            aria-label={`${label} ${bound === 'min' ? 'minimum' : 'maximum'}`}
            placeholder={bound === 'min' ? 'Min' : 'Max'}
            value={filters[bound + prefix]}
            onChange={(event) => update(bound + prefix, event.target.value)}
          />
        ))}
      </div>
    </Field>
  );
  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="left" className="trace-filter-sheet">
        <SheetHeader>
          <SheetTitle>Trace filters</SheetTitle>
          <SheetDescription>Filter operations within this trace.</SheetDescription>
        </SheetHeader>
        <div className="trace-filter-content">
          <div className="trace-filter-preferences">
            <Field orientation="horizontal">
              <FieldLabel htmlFor="trace-filter-keep">Keep trace filters on reload</FieldLabel>
              <Switch id="trace-filter-keep" checked={keep} onCheckedChange={setKeep} />
            </Field>
            <Button variant="ghost" size="sm" onClick={() => setFilters({ ...emptyTraceFilters })}>
              Reset all filters
            </Button>
          </div>
          <FieldGroup>
            {operations.some((op) => op.protocol === 'mcp') && (
              <FieldSet>
                <FieldLegend>MCP</FieldLegend>
                <FieldGroup>
                  {select(
                    'mcpTool',
                    'MCP tool',
                    options((op) => op.tool)
                  )}
                  {select(
                    'mcpMethod',
                    'MCP method',
                    options((op) => op.mcpMethod)
                  )}
                  {select(
                    'mcpCategory',
                    'MCP category',
                    options((op) => op.category)
                  )}
                  {range('Tokens', 'Total tokens')}
                </FieldGroup>
              </FieldSet>
            )}
            <FieldSet>
              <FieldLegend>HTTP</FieldLegend>
              <FieldGroup>
                {select(
                  'status',
                  'HTTP status',
                  options((op) => String(op.status))
                )}
                {select(
                  'method',
                  'HTTP method',
                  options((op) => op.method)
                )}
                <Field>
                  <FieldLabel htmlFor="trace-filter-path">Trace path</FieldLabel>
                  <Input
                    id="trace-filter-path"
                    placeholder="e.g. /mcp"
                    value={filters.path}
                    onChange={(event) => update('path', event.target.value)}
                  />
                </Field>
              </FieldGroup>
            </FieldSet>
            <FieldSet>
              <FieldLegend>Tags, timing and host</FieldLegend>
              <FieldGroup>
                {select(
                  'tag',
                  'Trace tag',
                  options((op) => op.tags)
                )}
                {range('Duration', 'Duration (ms)')}
                {select(
                  'host',
                  'Host',
                  options((op) => new URL(op.url).host)
                )}
              </FieldGroup>
            </FieldSet>
          </FieldGroup>
        </div>
      </SheetContent>
    </Sheet>
  );
}
