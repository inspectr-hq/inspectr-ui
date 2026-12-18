import React, { useId } from 'react';

const ranges = [
  ['last_30_days', 'Last 30 complete days'],
  ['last_7_days', 'Last 7 complete days'],
  ['last_calendar_month', 'Last calendar month'],
  ['custom', 'Custom UTC range']
];

export default function FilterControls({ filters, onChange, tags = [] }) {
  const tagListId = useId();
  const update = (patch) => onChange({ ...filters, ...patch });
  return (
    <div className="dashboard-controls">
      <label>
        Range{' '}
        <select value={filters.range} onChange={(event) => update({ range: event.target.value })}>
          {ranges.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {filters.range === 'custom' && (
        <>
          {['from', 'to'].map((key) => (
            <label key={key}>
              {key === 'from' ? 'From (UTC)' : 'Until (UTC, exclusive)'}
              <input
                type="date"
                value={filters[key]?.slice(0, 10) || ''}
                onChange={(event) =>
                  update({ [key]: event.target.value ? `${event.target.value}T00:00:00Z` : '' })
                }
              />
            </label>
          ))}
        </>
      )}
      <label>
        Tag
        <input
          list={tagListId}
          value={filters.tag || ''}
          placeholder="All operations"
          onChange={(event) => update({ tag: event.target.value })}
        />
        <datalist id={tagListId}>
          {tags.map((tag) => (
            <option key={tag} value={tag} />
          ))}
        </datalist>
      </label>
    </div>
  );
}
