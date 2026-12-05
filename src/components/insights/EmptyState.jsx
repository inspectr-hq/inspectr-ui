import React from 'react';
import '../../styles/insights.css';
export default function EmptyState({ message = 'No operations captured yet.' }) {
  return (
    <div className="insights-empty" role="status">
      {message}
    </div>
  );
}
