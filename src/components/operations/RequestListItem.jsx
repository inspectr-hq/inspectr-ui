// src/components/operations/RequestListItem.jsx
import React from 'react';
import { getMcpMetadata, isMcpOperation, analyzeSseResponse, parseJson } from '../../utils/mcp.js';
import { formatDuration } from '../../utils/formatters.js';
import { RiDeleteBinLine } from '@remixicon/react';
import { MethodLabel, ProtocolBadge, StatusBadge } from '../ui/operation-labels.jsx';
import McpBadge from '../mcp/McpBadge.jsx';
import { Tooltip } from '../ToolTip.jsx';
import { isRestApiOperation } from '../../utils/requestProtocol.js';

const selectedClass = 'border-l-primary bg-selection';

const RequestListItem = ({
  operation,
  opId,
  onSelect,
  onRemove,
  selected,
  showQueryParams = false,
  viewMode = 'table',
  selectedOperationRef
}) => {
  const handleSelect = (operation) => {
    onSelect(operation);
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
  const method = operation?.method || operation?.request?.method || 'GET';
  const status = operation?.status_code ?? operation?.response?.status;
  const path = basePath || operation?.url || operation?.request?.url || 'Unknown path';
  const tags = operation?.meta?.tags || operation?.tags || [];
  const isMcp = Boolean(
    isMcpOperation(operation) ||
    operation?.meta?.mcp ||
    operation?.mcp ||
    tags.some((tag) => String(tag).startsWith('mcp.'))
  );
  const protocol = isMcp
    ? 'mcp'
    : operation?.meta?.webhook ||
        /webhook/i.test(path) ||
        tags.some((tag) => /webhook/i.test(String(tag)))
      ? 'webhook'
      : operation?.protocol === 'sse' || analyzeSseResponse(operation).hasEvents
        ? 'sse'
        : isRestApiOperation(operation)
          ? 'api'
          : null;
  const mcpMeta = isMcp ? getMcpMetadata(operation) : null;
  const mcpRequest = isMcp
    ? parseJson(operation?.request?.body || operation?.request_body || operation?.body)
    : null;
  const mcpMethod = mcpMeta?.method || operation?.mcp_method || mcpRequest?.method;
  const mcpLabel =
    mcpMeta?.name ||
    operation?.mcp_tool ||
    operation?.mcp_resource ||
    operation?.mcp_prompt ||
    mcpRequest?.params?.name ||
    mcpRequest?.params?.uri ||
    mcpMethod ||
    null;

  return (
    <li
      ref={selected ? selectedOperationRef : null}
      className={`group flex cursor-pointer items-center border-b border-border border-l-[3px] transition-colors hover:bg-muted/70 ${viewMode === 'list' ? 'min-h-14' : 'min-h-9'} ${selected ? selectedClass : 'border-l-transparent'}`}
      onClick={() => handleSelect(operation)}
    >
      <div
        className={`flex min-w-0 w-full items-center gap-2 px-4 py-1 [container-type:inline-size] [container-name:requestlist] ${viewMode === 'list' ? 'items-start' : ''}`}
      >
        {viewMode === 'list' ? (
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex min-w-0 items-center gap-2">
              <StatusBadge status={status || 'N/A'} className="shrink-0" />
              <MethodLabel method={method} className="shrink-0 text-[13px]" />
              <div
                className="min-w-0 truncate font-mono text-[13px] font-medium text-foreground"
                title={fullPath}
              >
                {basePath ? (
                  <React.Fragment>
                    <span>{basePath}</span>
                    {hasQuery && <span className="text-muted-foreground">{qs}</span>}
                  </React.Fragment>
                ) : (
                  fullPath
                )}
              </div>
              {mcpLabel && (
                <McpBadge
                  method={mcpMethod || ''}
                  size="compact"
                  className="pointer-events-none hidden [@container(min-width:480px)]:inline-flex"
                >
                  {mcpLabel}
                </McpBadge>
              )}
            </div>
            <div className="flex items-center gap-2 pl-1 font-sans text-micro text-muted-foreground">
              <span className="hidden [@container(min-width:400px)]:inline">
                {formatTime(operation?.time || operation?.request?.timestamp)}
              </span>
              <span className="hidden [@container(min-width:560px)]:inline">
                {formatDuration(operation?.duration ?? operation?.timing?.duration)}
              </span>
              {mcpLabel ? (
                <McpBadge
                  method={mcpMethod || ''}
                  size="compact"
                  className="pointer-events-none hidden [@container(min-width:480px)]:inline-flex"
                >
                  {mcpLabel}
                </McpBadge>
              ) : protocol ? (
                <ProtocolBadge
                  kind={protocol}
                  className="hidden [@container(min-width:480px)]:inline-flex"
                />
              ) : null}
            </div>
          </div>
        ) : (
          <>
            <span className="w-12 shrink-0">
              <StatusBadge status={status || 'N/A'} />
            </span>
            <MethodLabel method={method} className="w-12 shrink-0 text-center text-[13px]" />
            <div
              className="min-w-0 grow truncate font-sans text-[13px] font-medium text-foreground"
              title={fullPath}
            >
              {basePath ? (
                <span>
                  <span>{basePath}</span>
                  {hasQuery && <span className="text-muted-foreground">{qs}</span>}
                </span>
              ) : (
                fullPath
              )}
            </div>
            {mcpLabel && (
              <McpBadge
                method={mcpMethod || ''}
                size="compact"
                className="pointer-events-none hidden [@container(min-width:480px)]:inline-flex"
              >
                {mcpLabel}
              </McpBadge>
            )}
            <div className="hidden w-[72px] shrink-0 text-center font-sans text-caption text-muted-foreground [@container(min-width:400px)]:block">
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
            <div className="hidden w-[72px] shrink-0 text-center text-caption text-muted-foreground [@container(min-width:560px)]:block">
              {operation?.duration ?? operation?.timing?.duration ?? 'N/A'} ms
            </div>
          </>
        )}
        {typeof onRemove === 'function' ? (
          <Tooltip content={`Delete ${method} ${path}`} sideOffset={0} className="px-3" asChild>
            <button
              type="button"
              aria-label={`Delete ${method} ${path}`}
              className="flex h-7 w-4 shrink-0 items-center justify-center rounded text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100"
              onClick={(e) => {
                e.stopPropagation();
                onRemove(opId);
              }}
            >
              <RiDeleteBinLine aria-hidden="true" className="size-4" />
            </button>
          </Tooltip>
        ) : null}
      </div>
    </li>
  );
};

export default RequestListItem;
