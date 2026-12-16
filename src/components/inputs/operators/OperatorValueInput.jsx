// src/components/inputs/operators/OperatorValueInput.jsx
import React from 'react';
import { Input, inputStyles } from '../../ui/input';
import { cn } from '../../../lib/utils';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../../ui/select';

const baseInputClassName = cn(inputStyles, 'block h-control px-2.5 py-0');

const valueHintClassName =
  'rounded-md border border-dashed border-gray-300 px-3 py-2 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400';

const getBooleanValue = (value) => {
  if (value === true) return 'true';
  if (value === false) return 'false';
  if (value === '' || value === null || value === undefined) return 'true';
  return String(value);
};

const getPlaceholder = (multiValue, valueType) => {
  if (multiValue) {
    return valueType === 'number' ? 'e.g. 100, 200' : 'Enter comma-separated values';
  }
  if (valueType === 'number') return 'e.g. 200';
  return 'e.g. /api/payments';
};

export default function OperatorValueInput({
  id,
  value,
  valueType = 'string',
  valueRequired = true,
  multiValue = false,
  onChange,
  className,
  hintClassName
}) {
  if (!valueRequired) {
    return (
      <div className={hintClassName || valueHintClassName}>
        This operator does not require a comparison value.
      </div>
    );
  }

  if (valueType === 'boolean') {
    return (
      <Select value={getBooleanValue(value)} onValueChange={(next) => onChange?.(next)}>
        <SelectTrigger id={id} className={className}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="true">true</SelectItem>
          <SelectItem value="false">false</SelectItem>
        </SelectContent>
      </Select>
    );
  }

  return (
    <Input
      id={id}
      type="text"
      value={value ?? ''}
      onChange={(event) => onChange?.(event.target.value)}
      placeholder={getPlaceholder(multiValue, valueType)}
      className={className}
    />
  );
}
