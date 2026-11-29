import React from 'react';
import EmptyState from './EmptyState.jsx';
import EndpointCard from './EndpointCard.jsx';
export default function EndpointMode({ endpoints, loading, error }) {
  if (loading) return <EmptyState message="Loading endpoint summary…" />;
  if (error)
    return (
      <div className="insights-error" role="alert">
        Failed to load endpoint summary: {error.message || 'Unexpected error'}
      </div>
    );
  if (!endpoints.length) return <EmptyState message="No endpoint activity to display yet." />;
  return (
    <div className="insights-endpoints">
      {endpoints.map((endpoint) => (
        <EndpointCard key={endpoint.key} endpoint={endpoint} />
      ))}
    </div>
  );
}
