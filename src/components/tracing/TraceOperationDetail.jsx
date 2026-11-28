import React from 'react';
import {
  TraceSummary,
  TraceProperties,
  TraceHttpExchange,
  TraceTags,
  TraceEmpty
} from './TraceInspection.jsx';

function HttpDetail({ operation }) {
  return (
    <section
      aria-label="Trace operation details"
      className="inspection-details trace-operation-inspector"
    >
      <TraceSummary operation={operation} />
      <TraceProperties operation={operation} />
      <div className="trace-http-inspector">
        <TraceHttpExchange operation={operation} />
      </div>
      <TraceTags operation={operation} />
    </section>
  );
}
export default function TraceOperationDetail({ operation, isLoading }) {
  return operation ? (
    <HttpDetail key={operation.id} operation={operation} />
  ) : (
    <TraceEmpty isLoading={isLoading} />
  );
}
