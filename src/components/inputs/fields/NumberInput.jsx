// src/components/inputs/fields/NumberInput.jsx
import React from 'react';
import { Input } from '../../ui/input';

export default function NumberInput({ id, descriptor, value, onChange, readOnly }) {
  if (!descriptor || descriptor.hidden) return null;
  const label = descriptor.label || descriptor.name;
  const isReadOnly = readOnly ?? Boolean(descriptor.readonly);
  const placeholder = descriptor.placeholder || '';
  const helpText = descriptor.help || descriptor.description;

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-medium text-gray-500 dark:text-gray-400">
        {label}
        {descriptor.required && <span className="ml-1 text-red-500">*</span>}
      </label>
      <Input
        id={id}
        type="number"
        step={descriptor.type === 'integer' ? 1 : 'any'}
        disabled={isReadOnly}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {helpText && <p className="text-xs text-gray-500 dark:text-gray-400">{helpText}</p>}
    </div>
  );
}
