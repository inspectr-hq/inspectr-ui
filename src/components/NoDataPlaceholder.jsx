// src/components/NoDataPlaceholder.jsx
import React from 'react';

function joinClassNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

export default function NoDataPlaceholder({ className = '' }) {
  return (
    <div
      className={joinClassNames(
        'flex items-center justify-center w-full h-full border border-dashed rounded-inspectr-default border-inspectr-border dark:border-dark-inspectr-border',
        className
      )}
    >
      <p className="text-inspectr-content text-inspectr-default dark:text-dark-inspectr-content">
        No data
      </p>
    </div>
  );
}
