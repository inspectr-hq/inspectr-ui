// src/components/TagPill.jsx
import React from 'react';
import { normalizeTag } from '../utils/normalizeTags.js';

export default function TagPill({
  tag,
  showRemove = false,
  onRemove,
  removeLabel = 'Remove tag',
  compact = false
}) {
  const normalized = typeof tag === 'string' ? normalizeTag(tag) : tag;
  if (!normalized) return null;

  const handleRemove = () => {
    if (!showRemove) return;
    onRemove?.(normalized);
  };

  const removeButton = showRemove ? (
    <button
      type="button"
      onClick={handleRemove}
      className="inline-flex size-4 -mr-1.5 p-0.5 items-center justify-center rounded-full text-[11px] font-semibold text-red-700 transition hover:bg-red-50 focus:outline-hidden dark:text-red-300 dark:hover:bg-red-950"
      aria-label={`${removeLabel} ${normalized.display}`.trim()}
      title={`${removeLabel} ${normalized.display}`.trim()}
    >
      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414
                     1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293
                     4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
          clipRule="evenodd"
        ></path>
      </svg>
    </button>
  ) : null;

  if (compact) {
    return (
      <span className="inline-flex min-h-6 items-center gap-1.5 rounded bg-muted pl-2 pr-1 text-caption font-normal text-muted-foreground">
        {normalized.display}
        {showRemove ? (
          <button
            type="button"
            onClick={handleRemove}
            className="inline-flex size-6 items-center justify-center rounded hover:bg-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`${removeLabel} ${normalized.display}`.trim()}
          >
            <svg
              aria-hidden="true"
              className="size-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path d="m6 6 12 12M6 18 18 6" />
            </svg>
          </button>
        ) : null}
      </span>
    );
  }

  if (normalized.type === 'kv') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 pl-2.5 pr-2.5 py-1 text-xs text-slate-700 dark:bg-dark-inspectr-background-subtle dark:text-dark-inspectr-content">
        <span className="font-semibold uppercase tracking-wide text-[10px] text-slate-600 dark:text-dark-inspectr-content">
          {normalized.key}:
        </span>
        <span className="font-mono text-[11px] text-slate-700 dark:text-dark-inspectr-content">
          {normalized.value}
        </span>
        {removeButton}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 pl-2.5 pr-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 dark:bg-dark-inspectr-background-subtle dark:text-dark-inspectr-content">
      {normalized.display}
      {removeButton}
    </span>
  );
}
