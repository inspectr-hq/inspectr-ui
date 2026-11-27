// src/components/insights/EmptyState.jsx

import React from 'react';

export default function EmptyState({ message = 'No operations captured yet.' }) {
  return (
    <div className="flex items-center justify-center rounded-inspectr-small border border-dashed border-inspectr-border py-16 text-sm text-inspectr-content-subtle dark:border-dark-inspectr-border dark:text-dark-inspectr-content">
      {message}
    </div>
  );
}
