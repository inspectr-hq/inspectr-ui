import React, { useId } from 'react';
import { Button } from '../../ui/button.jsx';
import { Input } from '../../ui/input.jsx';
import { Switch } from '../../ui/switch.jsx';
import { Field, FieldLabel } from '../../ui/field.jsx';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem
} from '../../ui/select.jsx';
export function Choice({ label, value, options, onChange }) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value || undefined} onValueChange={onChange}>
        <SelectTrigger id={id} aria-label={label}>
          <SelectValue placeholder="Select an option" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map(([key, name]) => (
              <SelectItem key={key} value={key}>
                {name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}

export function TextField({ label, value, onChange, ...props }) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        value={value || ''}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
    </Field>
  );
}

export function SegmentedOptions({
  label,
  groupLabel = label,
  value,
  options,
  onChange,
  description,
  disabledOption
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <div className="dashboard-segmented-options" role="group" aria-label={groupLabel}>
        {options.map(([option, text]) => (
          <Button
            key={option}
            size="sm"
            variant={value === option ? 'secondary' : 'ghost'}
            aria-pressed={value === option}
            disabled={disabledOption?.(option)}
            onClick={() => onChange(option)}
          >
            {text}
          </Button>
        ))}
      </div>
      {description && <small>{description}</small>}
    </Field>
  );
}

export function DisplayToggle({ label, description, checked, onChange }) {
  const id = useId();
  return (
    <div className="dashboard-display-toggle">
      <div>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {description && <small>{description}</small>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

const cartesianTypes = ['line', 'area', 'combo', 'bar', 'stacked_bar', 'percentile'];

export function DisplayOptions({ tile, sourceType, onChange }) {
  const display = tile.display || {};
  const update = (patch) => {
    const next = Object.fromEntries(
      Object.entries({ ...display, ...patch }).filter(([, value]) => value !== undefined)
    );
    onChange({ ...tile, display: next });
  };
  const metric = ['metric', 'metric_group'].includes(tile.type);
  const chart = [...cartesianTypes, 'donut'].includes(tile.type);
  const valuesByDefault = ['bar_list', 'heatmap'].includes(tile.type);
  if (['text', 'operation_list', 'html', 'markdown'].includes(tile.type)) return null;
  return (
    <div className="dashboard-display-options">
      {['bar_list', 'donut', 'table'].includes(tile.type) && (
        <DisplayToggle
          label="Show tile filter"
          description="Filter this tile by a category from its heading."
          checked={Boolean(display.show_tile_filter)}
          onChange={(value) => update({ show_tile_filter: value || undefined })}
        />
      )}
      {metric && sourceType === 'statistics.overview' && (
        <DisplayToggle
          label="Show trend"
          description="Compare captured values with the previous period. Unknown coverage is marked."
          checked={display.show_trend !== false}
          onChange={(show_trend) => update({ show_trend })}
        />
      )}
      {chart && (
        <DisplayToggle
          label="Show legend"
          description="Label chart series and groups."
          checked={display.show_legend !== false}
          onChange={(show_legend) => update({ show_legend })}
        />
      )}
      {tile.type === 'scatter' && (
        <Choice
          label="Horizontal scale"
          value={display.x_scale || 'linear'}
          options={[
            ['linear', 'Linear'],
            ['log', 'Logarithmic']
          ]}
          onChange={(value) => update({ x_scale: value === 'linear' ? undefined : value })}
        />
      )}
      {[...cartesianTypes, 'scatter'].includes(tile.type) && (
        <DisplayToggle
          label="Show gridlines"
          checked={display.show_gridlines !== false}
          onChange={(value) => update({ show_gridlines: value ? undefined : false })}
        />
      )}
      {tile.type === 'area' && (
        <DisplayToggle
          label="Stack series"
          description="Add series together when they are parts of one total."
          checked={Boolean(display.stacked)}
          onChange={(value) => update({ stacked: value || undefined })}
        />
      )}
      {['line', 'area', 'combo', 'percentile'].includes(tile.type) && (
        <>
          <Choice
            label="Line style"
            value={display.line_style || 'linear'}
            options={[
              ['linear', 'Linear'],
              ['monotone', 'Smooth'],
              ['step', 'Stepped']
            ]}
            onChange={(value) => update({ line_style: value === 'linear' ? undefined : value })}
          />
          <DisplayToggle
            label="Show data points"
            checked={Boolean(display.show_points)}
            onChange={(value) => update({ show_points: value || undefined })}
          />
        </>
      )}
      {['bar', 'stacked_bar'].includes(tile.type) && (
        <Choice
          label="Bar orientation"
          value={display.bar_orientation || 'vertical'}
          options={[
            ['vertical', 'Vertical'],
            ['horizontal', 'Horizontal']
          ]}
          onChange={(value) =>
            update({ bar_orientation: value === 'vertical' ? undefined : value })
          }
        />
      )}
      {tile.type === 'bar_list' && (
        <>
          <Choice
            label="List style"
            value={display.bar_list_style || 'inline'}
            options={[
              ['inline', 'Inline bars'],
              ['track', 'Bars below labels']
            ]}
            onChange={(value) => update({ bar_list_style: value === 'inline' ? undefined : value })}
          />
          {display.bar_list_style === 'track' && (
            <>
              <DisplayToggle
                label="Show bar track"
                checked={display.show_track !== false}
                onChange={(value) => update({ show_track: value ? undefined : false })}
              />
              <Choice
                label="Row spacing"
                value={display.row_density || 'comfortable'}
                options={[
                  ['comfortable', 'Comfortable'],
                  ['compact', 'Compact']
                ]}
                onChange={(value) =>
                  update({ row_density: value === 'comfortable' ? undefined : value })
                }
              />
            </>
          )}
        </>
      )}
      {['bar', 'stacked_bar', 'bar_list', 'heatmap'].includes(tile.type) && (
        <DisplayToggle
          label="Show values"
          checked={display.show_values ?? valuesByDefault}
          onChange={(value) =>
            update({ show_values: value === valuesByDefault ? undefined : value })
          }
        />
      )}
      {tile.type === 'donut' && (
        <DisplayToggle
          label="Show center total"
          checked={display.show_total !== false}
          onChange={(value) => update({ show_total: value ? undefined : false })}
        />
      )}
      <DisplayToggle
        label="Compact numbers"
        description="Display 12.4k instead of 12,400."
        checked={Boolean(display.compact_numbers)}
        onChange={(compact_numbers) => update({ compact_numbers })}
      />
      <Choice
        label="Decimal places"
        value={display.decimal_places == null ? 'auto' : String(display.decimal_places)}
        options={[
          ['auto', 'Automatic'],
          ...Array.from({ length: 7 }, (_, index) => [String(index), String(index)])
        ]}
        onChange={(value) =>
          update({ decimal_places: value === 'auto' ? undefined : Number(value) })
        }
      />
      {(chart || ['bar_list', 'scatter'].includes(tile.type)) && (
        <Choice
          label="Series color"
          value={display.series_color || 'blue'}
          options={[
            ['blue', 'Inspectr blue'],
            ['teal', 'Teal'],
            ['purple', 'Purple'],
            ['orange', 'Orange']
          ]}
          onChange={(series_color) => update({ series_color })}
        />
      )}
      {tile.type === 'table' && (
        <>
          <DisplayToggle
            label="Show column headers"
            checked={display.show_headers !== false}
            onChange={(show_headers) => update({ show_headers })}
          />
          <Choice
            label="Row density"
            value={display.row_density || 'comfortable'}
            options={[
              ['comfortable', 'Comfortable'],
              ['compact', 'Compact']
            ]}
            onChange={(row_density) => update({ row_density })}
          />
        </>
      )}
    </div>
  );
}
