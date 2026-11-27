// src/components/operations/RequestListItem.jsx
import React from 'react';
import { getStatusClass } from '../../utils/getStatusClass.js';
import { getMethodTextClass } from '../../utils/getMethodClass.js';
import { formatDuration } from '../../utils/formatters.js';

const selectedClass = [
  'bg-blue-100 dark:bg-blue-900/30',
  'border-blue-700 dark:border-blue-500'
].join(' ');
const baseBorderClass = 'border-l-4';

const RequestListItem = ({
  operation,
  opId,
  onSelect,
  onRemove,
  selected,
  showQueryParams = false,
  selectedOperationRef
}) => {
  const handleSelect = (operation) => {
    onSelect(operation);
  };

  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };

  const basePath = operation?.path || operation?.request?.path;
  const query = operation?.query_params || operation?.request?.query_params;
  let fullPath = basePath || operation?.url || operation?.request?.url;

  const hasQuery = showQueryParams && basePath && Array.isArray(query) && query.length > 0;
  const qs = hasQuery ? `?${query.map((p) => `${p.name}=${p.value}`).join('&')}` : '';
  if (hasQuery) {
    fullPath = `${basePath}${qs}`;
  }

  return (
    <li
      ref={selected ? selectedOperationRef : null}
      className={`flex items-center cursor-pointer hover:bg-gray-200 dark:hover:bg-dark-inspectr-background-subtle ${baseBorderClass} ${selected ? selectedClass : 'border-transparent'}`}
      onClick={() => {
        handleSelect(operation);
      }}
    >
      <div className="flex items-center py-1 px-2 w-full [container-type:inline-size] [container-name:requestlist]">
        <div className="w-16 flex justify-center">
          <span
            className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getStatusClass(
              operation?.status_code ?? operation?.response?.status
            )}`}
          >
            {(operation?.status_code ?? operation?.response?.status) || 'N/A'}
          </span>
        </div>
        <div
          className={`w-20 text-center font-medium ${getMethodTextClass(operation?.method || operation?.request?.method)}`}
        >
          {operation?.method || operation?.request?.method || 'GET'}
        </div>
        <div
          className="flex-grow truncate text-left text-inspectr-content-strong dark:text-dark-inspectr-content-strong"
          title={fullPath}
        >
          {basePath ? (
            <>
              <span>{basePath}</span>
              {hasQuery && <span className="text-gray-400 dark:text-gray-400">{qs}</span>}
            </>
          ) : (
            fullPath
          )}
        </div>
        <div className="w-20 text-gray-900 dark:text-dark-inspectr-content text-center text-xs hidden [@container(min-width:440px)]:inline">
          {operation?.time
            ? formatTime(operation.time)
            : operation?.request?.timestamp
              ? formatTime(operation.request.timestamp)
              : 'N/A'}
        </div>
        {/*<div className="flex flex-col text-left">*/}
        {/*  <div className="w-20 text-gray-500 text-xs font-bold">*/}
        {/*    {operation?.request?.timestamp ? formatDate(operation.request.timestamp) : 'N/A'}*/}
        {/*  </div>*/}
        {/*  <div className="w-20 text-gray-500 text-xs">*/}
        {/*    {operation?.request?.timestamp ? formatTime(operation.request.timestamp) : 'N/A'}*/}
        {/*  </div>*/}
        {/*</div>*/}
        <div className="w-16 text-gray-500 dark:text-dark-inspectr-content text-center text-xs hidden [@container(min-width:520px)]:inline">
          {formatDuration(operation?.duration ?? operation?.timing?.duration)}
        </div>
        {typeof onRemove === 'function' ? (
          <button
            className="w-8 h-8 flex items-center justify-center cursor-pointer text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
            onClick={(e) => {
              e.stopPropagation();
              onRemove(opId);
            }}
          >
            ✕
          </button>
        ) : null}
      </div>
    </li>
  );
};

export default RequestListItem;
