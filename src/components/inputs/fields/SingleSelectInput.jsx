// src/components/inputs/fields/SingleSelectInput.jsx
import React from 'react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../../ui/select';

export default function SingleSelectInput({ id, descriptor, value, onChange, provider, readOnly }) {
  if (!descriptor || descriptor.hidden) return null;
  const label = descriptor.label || descriptor.name;
  const isReadOnly = readOnly ?? Boolean(descriptor.readonly);
  const helpText = descriptor.help || descriptor.description;

  const list = (descriptor.choices || []).filter(
    (choice) => !choice.group || !provider || choice.group === provider
  );

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-medium text-gray-500 dark:text-gray-400">
        {label}
        {descriptor.required && <span className="ml-1 text-red-500">*</span>}
      </label>
      <Select
        value={typeof value === 'string' ? value : (value ?? undefined)}
        onValueChange={onChange}
        disabled={isReadOnly || !list.length}
      >
        <SelectTrigger id={id} aria-label={label}>
          <SelectValue placeholder={list.length ? undefined : 'No options available'} />
        </SelectTrigger>
        <SelectContent>
          {list.map((choice) => (
            <SelectItem key={choice.value} value={choice.value} title={choice.description || ''}>
              {choice.label || choice.value}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {helpText && <p className="text-xs text-gray-500 dark:text-gray-400">{helpText}</p>}
    </div>
  );
}
