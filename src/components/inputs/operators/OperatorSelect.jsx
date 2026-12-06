// src/components/inputs/operators/OperatorSelect.jsx
import React from 'react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../../ui/select';

export default function OperatorSelect({
  id,
  value,
  options = [],
  onChange,
  disabled = false,
  className = ''
}) {
  const availableOptions = Array.isArray(options) ? options : [];
  const hasOptions = availableOptions.length > 0;
  const selectValue = value ?? '';

  return (
    <Select
      value={hasOptions ? selectValue : undefined}
      onValueChange={onChange}
      disabled={disabled || !hasOptions}
    >
      <SelectTrigger id={id} className={className} aria-label="Operator">
        <SelectValue placeholder={hasOptions ? undefined : 'No operators available'} />
      </SelectTrigger>
      <SelectContent>
        {availableOptions.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
