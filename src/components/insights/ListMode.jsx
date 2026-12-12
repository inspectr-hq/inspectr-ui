// src/components/insights/ListMode.jsx

import React from 'react';

import EmptyState from './EmptyState.jsx';
import OperationCard from './OperationCard.jsx';
import { MAX_LIST_ITEMS } from './constants.js';

export default function ListMode({ operations }) {
  if (!operations.length) {
    return <EmptyState message="Operations will appear here once traffic flows." />;
  }

  return (
    <div className="insights-operation-grid">
      {operations.slice(0, MAX_LIST_ITEMS).map((operation) => (
        <OperationCard key={operation.id} operation={operation} />
      ))}
    </div>
  );
}
