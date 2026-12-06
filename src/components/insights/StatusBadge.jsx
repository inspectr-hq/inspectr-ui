import React from 'react';
import { StatusBadge as OperationStatusBadge } from '../ui/operation-labels.jsx';
export default function StatusBadge({ status }) {
  return (
    <OperationStatusBadge status={status ?? 'Unavailable'} size="sm" className="insights-status" />
  );
}
