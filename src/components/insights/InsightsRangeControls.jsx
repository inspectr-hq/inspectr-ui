import React, { useId, useMemo, useRef, useEffect } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import ConfigurationDialog from '../ui/configuration-dialog';
import { getTimeRangePresets } from '../../utils/timeRange.js';
import '../../styles/insights.css';

export function RangePresetButtons({
  presets,
  selectedRange,
  onSelect,
  onCustomClick,
  customButtonRef,
  customValue = 'Custom'
}) {
  return (
    <div className="insights-range-presets" role="group" aria-label="Date range">
      {presets.map((preset) => (
        <Button
          type="button"
          key={preset.value || preset.label}
          variant="outline"
          size="sm"
          title={preset.tooltip}
          aria-pressed={selectedRange === (preset.value || preset.label)}
          onClick={() => onSelect(preset)}
        >
          {preset.label}
        </Button>
      ))}
      <Button
        ref={customButtonRef}
        type="button"
        variant="outline"
        size="sm"
        aria-pressed={selectedRange === customValue}
        onClick={onCustomClick}
      >
        Custom
      </Button>
    </div>
  );
}

// Table and timeline retain their range/query state; this owns the shared accessible controls.
export default function InsightsRangeControls({
  selectedRange,
  onSelect,
  onCustomClick,
  referenceDate,
  open,
  onClose,
  onApply,
  values,
  onChange,
  error
}) {
  const presets = useMemo(() => getTimeRangePresets(referenceDate), [referenceDate]);
  const formId = useId();
  const errorRef = useRef();
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  return (
    <>
      <RangePresetButtons
        presets={presets}
        selectedRange={selectedRange}
        onSelect={onSelect}
        onCustomClick={onCustomClick}
      />
      <ConfigurationDialog
        open={open}
        onClose={onClose}
        title="Custom date range"
        size="compact"
        closeLabel="Close date range"
        footer={
          <>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form={formId}>
              Apply range
            </Button>
          </>
        }
      >
        <form
          id={formId}
          onSubmit={(event) => {
            event.preventDefault();
            onApply();
          }}
          className="insights-range-form"
        >
          <div className="insights-range-fields">
            {[
              ['startDate', 'Start date', 'date'],
              ['startTime', 'Start time', 'time'],
              ['endDate', 'End date', 'date'],
              ['endTime', 'End time', 'time']
            ].map(([key, label, type]) => (
              <label key={key} htmlFor={`${formId}-${key}`}>
                {label}
                <Input
                  id={`${formId}-${key}`}
                  type={type}
                  value={values[key]}
                  onChange={(event) => onChange(key, event.target.value)}
                />
              </label>
            ))}
          </div>
          {error && (
            <p ref={errorRef} role="alert" tabIndex={-1} className="insights-inline-error">
              {error}
            </p>
          )}
        </form>
      </ConfigurationDialog>
    </>
  );
}
