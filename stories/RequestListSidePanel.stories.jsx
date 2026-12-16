// src/components/RequestListSidePanel.stories.jsx
import React, { useState } from 'react';
import RequestListSidePanel from '../src/components/operations/RequestListSidePanel.jsx';

const action = () => () => {};

export default {
  title: 'Components/Operations/RequestListSidePanel',
  component: RequestListSidePanel
};

const Template = (args) => {
  // Local state to control the panel and its values.
  const [isOpen, setIsOpen] = useState(args.isOpen);
  const [sortField, setSortField] = useState(args.sortField);
  const [sortDirection, setSortDirection] = useState(args.sortDirection);
  const [filters, setFilters] = useState(args.filters);

  const handleClose = () => {
    action('onClose')();
    setIsOpen(false);
  };

  return (
    <>
      {/* A button to open the panel */}
      <button
        onClick={() => setIsOpen(true)}
        className="mb-4 px-4 py-2 bg-blue-500 text-white rounded"
      >
        Open Side Panel
      </button>

      <RequestListSidePanel
        {...args}
        isOpen={isOpen}
        onClose={handleClose}
        sortField={sortField}
        sortDirection={sortDirection}
        filters={filters}
        setSortField={(value) => {
          action('setSortField')(value);
          setSortField(value);
        }}
        setSortDirection={(value) => {
          action('setSortDirection')(value);
          setSortDirection(value);
        }}
        setFilters={(newFilters) => {
          action('setFilters')(newFilters);
          setFilters(newFilters);
        }}
      />
    </>
  );
};

export const OpenPanel = Template.bind({});
OpenPanel.args = {
  isOpen: true,
  sortField: 'time',
  sortDirection: 'desc',
  filters: {}
};

export const ClosedPanel = Template.bind({});
ClosedPanel.args = {
  isOpen: false,
  sortField: 'time',
  sortDirection: 'desc',
  filters: {}
};

export const ActiveFilters = Template.bind({});
ActiveFilters.args = {
  isOpen: true,
  sortField: 'status_code',
  sortDirection: 'asc',
  filters: {
    timestampRange: '24H',
    status: [500],
    method: ['POST'],
    path: '/api',
    tags: ['production'],
    durationMin: '200',
    host: 'api.example.test'
  },
  activeFiltersCount: 7,
  totalCount: 42,
  tagOptions: ['production']
};

export const TraceFilter = Template.bind({});
TraceFilter.args = {
  isOpen: true,
  sortField: 'time',
  sortDirection: 'desc',
  filters: {},
  traceOptions: [
    { trace_id: 'trace-checkout-1042', operation_count: 7, first_seen: '2026-12-16T10:24:00Z' },
    { trace_id: 'trace-mcp-inventory', operation_count: 3, first_seen: '2026-12-16T09:18:00Z' },
    { trace_id: 'trace-webhook-24cd', operation_count: 2, first_seen: '2026-12-15T16:42:00Z' }
  ]
};
