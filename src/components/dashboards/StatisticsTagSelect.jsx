import React, { useId } from 'react';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem
} from '../ui/select';

export default function StatisticsTagSelect({
  label,
  tags,
  value,
  onChange,
  loading,
  disabled,
  visibleLabel = false
}) {
  const id = useId();
  const display = value || 'All operations';
  return (
    <div className="statistics-tag-select">
      {visibleLabel && <label htmlFor={id}>{label}</label>}
      <Select
        value={value || '__all__'}
        onValueChange={(next) => onChange(next === '__all__' ? null : next)}
        disabled={disabled || loading}
      >
        <SelectTrigger id={id} aria-label={`${label}: ${display}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="__all__">All operations</SelectItem>
            {tags.map((tag) => (
              <SelectItem key={tag} value={tag}>
                {tag}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
