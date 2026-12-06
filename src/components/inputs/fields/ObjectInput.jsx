// src/components/inputs/fields/ObjectInput.jsx
import React from 'react';
import { Textarea } from '../../ui/textarea';

export default function ObjectInput({ id, descriptor, value, onChange, readOnly }) {
  if (!descriptor || descriptor.hidden) return null;
  const label = descriptor.label || descriptor.name;
  const isReadOnly = readOnly ?? Boolean(descriptor.readonly);
  const placeholder = descriptor.placeholder || '';
  const helpText = descriptor.help || descriptor.description;

  const textValue = typeof value === 'string' ? value : value ? JSON.stringify(value, null, 2) : '';

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-medium text-gray-500 dark:text-gray-400">
        {label}
        {descriptor.required && <span className="ml-1 text-red-500">*</span>}
      </label>
      <Textarea
        id={id}
        rows={4}
        disabled={isReadOnly}
        value={textValue}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {helpText && <p className="text-xs text-gray-500 dark:text-gray-400">{helpText}</p>}
    </div>
  );
}
