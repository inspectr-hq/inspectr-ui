import React from 'react';
import '../../styles/insights.css';
export default function MethodBadge({ method }) {
  return (
    <span className="insights-method" data-method={method?.toUpperCase()}>
      {method || 'N/A'}
    </span>
  );
}
