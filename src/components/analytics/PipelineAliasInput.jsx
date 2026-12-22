import React, { useState } from 'react';
import { Input } from '../ui/input.jsx';

export default function PipelineAliasInput({
  name,
  inputs,
  onRename,
  onFinish,
  ariaLabel,
  compact = false
}) {
  const [error, setError] = useState('');

  const commit = (event) => {
    const next = event.target.value.trim();
    if (next === name) {
      setError('');
      onFinish?.();
      return;
    }
    const duplicate = Object.keys(inputs).some(
      (key) => key !== name && key.toLowerCase() === next.toLowerCase()
    );
    if (
      !/^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(next) ||
      /^(sqlite_|operation_metadata$|snapshot_data$)/i.test(next) ||
      duplicate
    ) {
      setError(
        duplicate ? 'This alias is already in use.' : 'Use a valid, non-reserved SQL identifier.'
      );
      event.target.value = name;
      return;
    }
    setError('');
    onRename(name, next);
    onFinish?.();
  };

  return (
    <label className="grid min-w-0 gap-1 text-xs text-muted-foreground">
      <span className={compact ? 'sr-only' : undefined}>SQL alias</span>
      <Input
        autoFocus={compact}
        aria-label={ariaLabel}
        className={compact ? 'font-mono text-xs' : undefined}
        defaultValue={name}
        onBlur={commit}
        onChange={() => setError('')}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
          if (event.key === 'Escape') {
            event.currentTarget.value = name;
            setError('');
            event.currentTarget.blur();
          }
        }}
        aria-invalid={!!error}
      />
      {error && (
        <span role="alert" className="text-destructive">
          {error}
        </span>
      )}
    </label>
  );
}
