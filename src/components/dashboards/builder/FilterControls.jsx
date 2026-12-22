import React, { useId, useRef, useState } from 'react';
import { RangePresetButtons } from '../../insights/InsightsRangeControls.jsx';
import StatisticsTagSelect from '../StatisticsTagSelect.jsx';
import { Button } from '../../ui/button.jsx';
import { Input } from '../../ui/input.jsx';
import ConfigurationDialog from '../../ui/configuration-dialog.jsx';
import { resolvedWindows } from './model.js';
import { getTimeRangePresets } from '../../../utils/timeRange.js';

const ranges = [
  { value: 'last_7_days', label: '7D', tooltip: 'Last 7 complete UTC days' },
  { value: 'last_30_days', label: '30D', tooltip: 'Last 30 complete UTC days' },
  { value: 'last_calendar_month', label: 'Last month', tooltip: 'Previous UTC calendar month' }
];

export function DashboardDataPeriod({ filters }) {
  if (!filters) return null;
  const { from, to } = resolvedWindows(filters);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return null;
  const formatUTC = (value) => {
    const iso = new Date(value).toISOString();
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso.slice(0, 16).replace('T', ' ');
  };
  return (
    <p className="dashboard-data-period">
      {formatUTC(from)} → {formatUTC(to)} UTC
    </p>
  );
}

export default function FilterControls({
  filters,
  onChange,
  tags = [],
  statisticsPresets = false
}) {
  const id = useId();
  const customButtonRef = useRef(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [dates, setDates] = useState({ from: '', to: '' });
  const [error, setError] = useState('');
  const [selectedExtra, setSelectedExtra] = useState(null);
  const extraPresets = statisticsPresets
    ? getTimeRangePresets()
        .filter((preset) => ['Today', '3M', '6M'].includes(preset.label))
        .map((preset) => ({ ...preset, value: preset.label }))
    : [];
  const presets = statisticsPresets
    ? [extraPresets[0], ...ranges.slice(0, 2), ...extraPresets.slice(1), ranges[2]]
    : ranges;
  const extraActive =
    selectedExtra &&
    filters.range === 'custom' &&
    selectedExtra?.from === filters.from &&
    selectedExtra?.to === filters.to;
  const update = (patch) => onChange({ ...filters, ...patch });
  const closeCustom = () => {
    setCustomOpen(false);
    requestAnimationFrame(() => customButtonRef.current?.focus());
  };
  const openCustom = () => {
    const window = resolvedWindows(filters);
    const fallback = resolvedWindows({ range: 'last_30_days' });
    const dateValue = (value, defaultValue) =>
      new Date(Number.isFinite(value) ? value : defaultValue).toISOString().slice(0, 16);
    setDates({
      from: dateValue(window.from, fallback.from),
      to: dateValue(window.to, fallback.to)
    });
    setError('');
    setCustomOpen(true);
  };
  const applyCustom = (event) => {
    event.preventDefault();
    const from = dates.from ? new Date(dates.from + 'Z') : null;
    const to = dates.to ? new Date(dates.to + 'Z') : null;
    const duration = from && to ? to.getTime() - from.getTime() : NaN;
    if (!Number.isFinite(duration) || duration <= 0 || duration > 366 * 86400000) {
      setError('Choose a valid UTC range of up to 366 days.');
      return;
    }
    setSelectedExtra(null);
    update({ range: 'custom', from: from.toISOString(), to: to.toISOString() });
    closeCustom();
  };
  const availableTags = [...new Set([...tags, ...(filters.tag ? [filters.tag] : [])])];
  return (
    <div className="dashboard-controls">
      <div className="dashboard-range-control" title="Presets use complete UTC days">
        <span className="dashboard-control-label">Time range</span>
        <RangePresetButtons
          presets={presets}
          selectedRange={extraActive ? selectedExtra.label : filters.range}
          customValue="custom"
          customButtonRef={customButtonRef}
          onSelect={(preset) => {
            if (preset.start) {
              const from = preset.start;
              const to = new Date(Date.parse(preset.end) + 1).toISOString();
              setSelectedExtra({ label: preset.label, from, to });
              update({ range: 'custom', from, to });
            } else {
              setSelectedExtra(null);
              update({ range: preset.value });
            }
          }}
          onCustomClick={openCustom}
        />
        {filters.range === 'custom' && !extraActive && !statisticsPresets && (
          <small>
            {filters.from?.slice(0, 16).replace('T', ' ')} to{' '}
            {filters.to?.slice(0, 16).replace('T', ' ')} UTC
          </small>
        )}
        {filters.range !== 'custom' && <small className="sr-only">Complete UTC days</small>}
      </div>
      {availableTags.length ? (
        <StatisticsTagSelect
          label="Filter by tag"
          visibleLabel
          tags={availableTags}
          value={filters.tag}
          onChange={(tag) => update({ tag: tag || '' })}
        />
      ) : (
        <label className="dashboard-tag-input">
          Filter by tag
          <Input
            placeholder="All operations"
            value={filters.tag || ''}
            onChange={(event) => update({ tag: event.target.value })}
          />
        </label>
      )}
      <ConfigurationDialog
        open={customOpen}
        onClose={closeCustom}
        title="Custom date range"
        description="Enter a UTC range. The end time is exclusive."
        size="compact"
        closeLabel="Close date range"
        footer={
          <>
            <Button type="button" variant="outline" onClick={closeCustom}>
              Cancel
            </Button>
            <Button type="submit" form={id + '-range'}>
              Apply range
            </Button>
          </>
        }
      >
        <form id={id + '-range'} onSubmit={applyCustom} className="dashboard-custom-range">
          {['from', 'to'].map((key) => (
            <label key={key} htmlFor={id + key}>
              {key === 'from' ? 'From (UTC)' : 'Until (UTC)'}
              <Input
                id={id + key}
                type="datetime-local"
                value={dates[key]}
                onChange={(event) => setDates({ ...dates, [key]: event.target.value })}
              />
            </label>
          ))}
          {error && <p role="alert">{error}</p>}
        </form>
      </ConfigurationDialog>
    </div>
  );
}
