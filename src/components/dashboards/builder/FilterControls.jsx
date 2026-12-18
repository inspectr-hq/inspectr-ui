import React, { useId, useRef, useState } from 'react';
import { RangePresetButtons } from '../../insights/InsightsRangeControls.jsx';
import StatisticsTagSelect from '../StatisticsTagSelect.jsx';
import { Button } from '../../ui/button.jsx';
import { Input } from '../../ui/input.jsx';
import ConfigurationDialog from '../../ui/configuration-dialog.jsx';
import { resolvedWindows } from './model.js';

const ranges = [
  { value: 'last_7_days', label: '7D', tooltip: 'Last 7 complete UTC days' },
  { value: 'last_30_days', label: '30D', tooltip: 'Last 30 complete UTC days' },
  { value: 'last_calendar_month', label: 'Last month', tooltip: 'Previous UTC calendar month' }
];

export default function FilterControls({ filters, onChange, tags = [] }) {
  const id = useId();
  const customButtonRef = useRef(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [dates, setDates] = useState({ from: '', to: '' });
  const [error, setError] = useState('');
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
    update({ range: 'custom', from: from.toISOString(), to: to.toISOString() });
    closeCustom();
  };
  const availableTags = [...new Set([...tags, ...(filters.tag ? [filters.tag] : [])])];
  return (
    <div className="dashboard-controls">
      <div className="dashboard-range-control" title="Presets use complete UTC days">
        <span className="dashboard-control-label">Time range</span>
        <RangePresetButtons
          presets={ranges}
          selectedRange={filters.range}
          customValue="custom"
          customButtonRef={customButtonRef}
          onSelect={(preset) => update({ range: preset.value })}
          onCustomClick={openCustom}
        />
        {filters.range === 'custom' && (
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
