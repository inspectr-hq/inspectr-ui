// src/components/operations/RequestDetail.jsx
import React, { useEffect, useId, useRef, useState } from 'react';
import ToastNotification from '../ToastNotification';
import { getMethodTextClass } from '../../utils/getMethodClass.js';
import { formatSize } from '../../utils/formatters.js';
import { Popover, PopoverTrigger, PopoverContent } from '../ui/popover.jsx';
import CopyButton from '../CopyButton.jsx';
import { useInspectr } from '../../context/InspectrContext';
import { Tooltip } from '../ToolTip.jsx';
import AuthIndicator from './AuthIndicator.jsx';
import { authenticationGuard } from '../../utils/inspectrMetadata.js';
import { normalizeTags, normalizeTag } from '../../utils/normalizeTags.js';
import useInspectrStorage from '../../hooks/useInspectrStorage.jsx';
import DialogDeleteConfirm from '../DialogDeleteConfirm.jsx';
import TagPill from '../TagPill.jsx';
import RequestDetailActions from './RequestDetailActions.jsx';
import { requestDetailLabelVisibility } from './requestDetailLayout.js';
import { shouldIncludeHeaderInCurl } from '../../utils/curlHeaders.js';
import { isMcpOperation, getMcpMetadata, parseJson, analyzeSseResponse } from '../../utils/mcp.js';
import { isRestApiOperation } from '../../utils/requestProtocol.js';
import { ProtocolBadge, StatusBadge } from '../ui/operation-labels.jsx';
import { RiArrowDownSLine } from '@remixicon/react';

const RequestDetail = ({
  operation,
  setCurrentTab,
  onRefresh,
  isRefreshing = false,
  initialCollapsed = false
}) => {
  // Get the client from context
  const { client, setToast, proxyEndpoint, featureConfig } = useInspectr();
  const actionFlags = featureConfig?.actions || {};
  const allowReplay = actionFlags.allowReplay !== false;
  const allowExport = actionFlags.allowExport !== false;
  const allowTagEdit = actionFlags.allowTagEdit !== false;

  const [copiedCurl, setCopiedCurl] = useState(false);
  const [copiedOperation, setCopiedOperation] = useState(false);
  const copiedOperationTimeoutRef = useRef(null);
  const [showCurlErrorToast, setShowCurlErrorToast] = useState(false);
  const [showUrlToast, setShowUrlToast] = useState(false);
  const [showReplayToast, setShowReplayToast] = useState(false);
  const [replayed, setReplayed] = useState(false);
  const [replayTargetValue, setReplayTargetValue] = useInspectrStorage(
    'replayTargetPreference',
    'original'
  );
  const replayTarget = replayTargetValue === 'proxy' ? 'proxy' : 'original';
  const [storedCollapsedValue, setStoredCollapsedValue] = useInspectrStorage(
    'requestDetailCollapsed',
    initialCollapsed ? 'true' : 'false'
  );
  const isCollapsed = storedCollapsedValue === 'true';
  const contentId = useId();

  useEffect(() => () => clearTimeout(copiedOperationTimeoutRef.current), []);

  // Local tag state for UI updates after delete
  const [localTagsRaw, setLocalTagsRaw] = useState(() => operation?.meta?.tags || []);
  useEffect(() => {
    setLocalTagsRaw(operation?.meta?.tags || []);
  }, [operation?.id, operation?.operation_id, operation?.meta?.tags]);

  // Delete tag dialog state
  const [pendingTag, setPendingTag] = useState(null);
  const [isDeletingTag, setIsDeletingTag] = useState(false);
  const [deleteTagError, setDeleteTagError] = useState('');

  // Calculate request size details
  const calculateRequestSize = () => {
    if (!operation?.request) return { headers: 0, body: 0, total: 0 };

    const headersSize = operation.request.headers_size || 0;
    const bodySize = operation.request.body_size || 0;

    return {
      headers: headersSize,
      body: bodySize,
      total: headersSize + bodySize
    };
  };

  // Calculate response size details
  const calculateResponseSize = () => {
    if (!operation?.response) return { headers: 0, body: 0, total: 0 };

    const headersSize = operation.response.headers_size || 0;
    const bodySize = operation.response.body_size || 0;

    return {
      headers: headersSize,
      body: bodySize,
      total: headersSize + bodySize
    };
  };

  const requestSize = calculateRequestSize();
  const responseSize = calculateResponseSize();

  const tags = normalizeTags(localTagsRaw);
  const hasTags = tags.length > 0;
  const hasProxy = Boolean(proxyEndpoint || operation?.meta?.proxy?.url);
  const hasInspectrCurl = Boolean(operation?.meta?.proxy?.url);

  useEffect(() => {
    if (!hasProxy && replayTargetValue === 'proxy') {
      setReplayTargetValue('original');
    }
  }, [hasProxy, replayTargetValue, setReplayTargetValue]);

  // Generate a cURL command string from the request data
  const generateCurlCommand = (targetUrl) => {
    if (!operation?.request) return;
    const { request } = operation;
    const { method, url, headers = [], body } = request;
    const finalUrl = targetUrl || url;
    let curlCommand = `curl -X ${method} '${finalUrl}'`;

    // Add headers
    const filteredHeaders = headers.filter((header) => shouldIncludeHeaderInCurl(header?.name));
    filteredHeaders.forEach((header) => {
      curlCommand += ` -H '${header.name}: ${header.value}'`;
    });

    // Add payload if it exists
    if (body) {
      curlCommand += ` --data '${body}'`;
    }
    return curlCommand;
  };

  // Copy the generated cURL command to the clipboard
  const handleCopyCurl = () => {
    const curlCommand = generateCurlCommand();
    navigator.clipboard
      .writeText(curlCommand)
      .then(() => {
        setCopiedCurl(true);
        setTimeout(() => setCopiedCurl(false), 2500);
      })
      .catch((err) => {
        console.error('[Inspectr] Failed to copy cURL command:', err);
        setShowCurlErrorToast(true);
      });
  };

  const getInspectrCurlUrl = () => {
    const proxyUrl = operation?.meta?.proxy?.url;
    if (!proxyUrl || !operation?.request?.url) return null;

    try {
      const proxy = new URL(proxyUrl);
      const original = new URL(operation.request.url);
      proxy.pathname = original.pathname || proxy.pathname;
      proxy.search = original.search;
      return proxy.toString();
    } catch (err) {
      console.warn('[Inspectr] Failed to build Inspectr cURL URL:', err);
      return proxyUrl;
    }
  };

  const handleCopyInspectrCurl = () => {
    const inspectrUrl = getInspectrCurlUrl();
    if (!inspectrUrl) return;
    const curlCommand = generateCurlCommand(inspectrUrl);
    navigator.clipboard
      .writeText(curlCommand)
      .then(() => {
        setToast?.({ message: 'Proxy cURL copied', type: 'success' });
      })
      .catch((err) => {
        console.error('[Inspectr] Failed to copy Inspectr cURL command:', err);
        setShowCurlErrorToast(true);
      });
  };

  const handleCopyOperation = () => {
    try {
      const data = operation ? { ...operation } : {};
      const json = JSON.stringify(data, null, 2);
      clearTimeout(copiedOperationTimeoutRef.current);
      setCopiedOperation(true);
      copiedOperationTimeoutRef.current = setTimeout(() => setCopiedOperation(false), 2500);
      navigator.clipboard
        .writeText(json)
        .then(() => {
          setToast?.({ message: 'Operation JSON copied', type: 'success' });
        })
        .catch((err) => {
          clearTimeout(copiedOperationTimeoutRef.current);
          setCopiedOperation(false);
          console.error('[Inspectr] Failed to copy operation JSON:', err);
          setToast?.({
            type: 'error',
            message: 'Failed to copy operation',
            subMessage: err?.message || 'Unable to copy the operation details.'
          });
        });
    } catch (err) {
      clearTimeout(copiedOperationTimeoutRef.current);
      setCopiedOperation(false);
      console.error('[Inspectr] Failed to copy operation JSON:', err);
      setToast?.({
        type: 'error',
        message: 'Failed to copy operation',
        subMessage: err?.message || 'Unable to copy the operation details.'
      });
    }
  };

  // Copy the URL to the clipboard
  const handleCopyUrl = () => {
    navigator.clipboard
      .writeText(operation.request.url)
      .then(() => {
        setShowUrlToast(true);
      })
      .catch((err) => {
        console.error('[Inspectr] Failed to copy URL:', err);
      });
  };

  // Replay the request using the SDK
  const handleReplay = () => {
    if (!allowReplay) return;
    client.operations
      .replay(operation, { replayTarget })
      .then(() => {
        setReplayed(true);
        setTimeout(() => setReplayed(false), 2500);
      })
      .catch((err) => {
        console.error('[Inspectr] Failed to replay request:', err);
        setShowReplayToast(true);
      });
  };

  // Download the operation as a JSON file
  const handleDownloadOperation = () => {
    if (!allowExport) return;
    try {
      const data = operation ? { ...operation } : {};
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const idPart = operation?.id ? String(operation.id) : String(Date.now());
      const filename = `operation_${idPart}.json`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('[Inspectr] Failed to download operation JSON:', err);
    }
  };

  // Tag delete handlers
  const handleRequestDeleteTag = (tag) => {
    if (!allowTagEdit) return;
    setPendingTag(tag);
    setDeleteTagError('');
  };

  const handleCancelDeleteTag = () => {
    setPendingTag(null);
    setDeleteTagError('');
  };

  const handleConfirmDeleteTag = async () => {
    if (!pendingTag) return;
    const opId = operation?.operation_id ?? operation?.id;
    if (!client?.operations || !opId) {
      setDeleteTagError('Operation or client not available');
      return;
    }
    try {
      setIsDeletingTag(true);
      setDeleteTagError('');
      await client.operations.deleteOperationTags(opId, { tag: pendingTag.raw });
      // Remove matching tags locally (case-insensitive, match token)
      const removeToken = pendingTag.token || normalizeTag(pendingTag.raw)?.token;
      setLocalTagsRaw((prev) =>
        Array.isArray(prev)
          ? prev.filter((t) => {
              const nt = normalizeTag(t);
              return !nt || nt.token !== removeToken;
            })
          : []
      );
      setToast?.({
        type: 'success',
        message: `Tag "${pendingTag.display}" removed from this operation`
      });
      setPendingTag(null);
    } catch (err) {
      console.error('Delete operation tag failed', err);
      setDeleteTagError(err?.message || 'Failed to delete tag');
      setToast?.({ type: 'error', message: err?.message || 'Failed to delete tag' });
    } finally {
      setIsDeletingTag(false);
    }
  };

  const traceInfo = operation?.meta?.trace || null;
  const traceId = traceInfo?.trace_id || null;
  const traceOperationId = operation?.operation_id || operation?.id || null;
  const encodedTraceId = traceId ? encodeURIComponent(traceId) : null;
  const encodedTraceOperationId = traceOperationId ? encodeURIComponent(traceOperationId) : null;
  const traceHref = encodedTraceId
    ? `#traces/${encodedTraceId}${encodedTraceOperationId ? `/${encodedTraceOperationId}` : ''}`
    : null;
  const traceSource = traceInfo?.source || null;
  const mcpMeta = getMcpMetadata(operation);
  const hasTrace = Boolean(traceId);
  const rawTags = Array.isArray(localTagsRaw) ? localTagsRaw.map((tag) => String(tag)) : [];
  const operationPath =
    operation?.request?.path || operation?.path || operation?.request?.url || '';
  const isMcpProtocol = Boolean(
    isMcpOperation(operation) ||
    mcpMeta ||
    operation?.mcp ||
    rawTags.some((tag) => tag.toLowerCase().startsWith('mcp.'))
  );
  const isWebhookProtocol = Boolean(
    operation?.meta?.webhook ||
    /webhook/i.test(operationPath) ||
    rawTags.some((tag) => /webhook/i.test(tag))
  );
  const isSseProtocol = Boolean(
    operation?.meta?.protocol === 'sse' ||
    operation?.meta?.sse ||
    analyzeSseResponse(operation).hasEvents
  );
  const isRestApiProtocol = isRestApiOperation(operation);

  // Info icon SVG.
  const InfoIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className="h-4 w-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z"
      />
    </svg>
  );

  const handleAuthIndicatorClick = () => {
    const guard = authenticationGuard(operation);
    if (guard) {
      if (typeof setCurrentTab === 'function') setCurrentTab('meta');
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent('inspectr:openMetaGuard', {
            detail: { name: guard.name }
          })
        );
      }, 150);
      return;
    }
    if (typeof setCurrentTab === 'function') {
      setCurrentTab('request');
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('inspectr:openRequestHeaders'));
      }, 50);
    } else {
      window.dispatchEvent(new CustomEvent('inspectr:openRequestHeaders'));
    }
  };

  const handleViewTrace = () => {
    if (!traceHref) return;
    const hashValue = traceHref;
    if (window.location.hash === hashValue) {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    } else {
      window.location.hash = hashValue;
    }
  };

  const handleOpenMcp = () => {
    if (typeof setCurrentTab === 'function') {
      setCurrentTab('mcp');
    }
  };
  const requestMethod = operation?.request?.method || operation?.method || 'GET';
  const requestPath =
    operation?.request?.path || operation?.path || operation?.request?.url || 'Unknown path';
  const requestStatus = operation?.response?.status ?? operation?.status_code;
  const requestStatusText =
    operation?.response?.status_text || operation?.response?.statusText || '';
  const requestTimestamp = operation?.request?.timestamp || operation?.time;
  const receivedAt = requestTimestamp
    ? new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(new Date(requestTimestamp))
    : 'N/A';
  const mcpMethod =
    mcpMeta?.method || parseJson(operation?.request?.body)?.method || operation?.mcp?.method;
  const mcpCategoryValue = String(
    mcpMeta?.category || mcpMeta?.type || mcpMethod?.split('/')?.[0] || ''
  ).toLowerCase();
  const mcpCategory =
    mcpCategoryValue === 'tools' || mcpCategoryValue === 'tool'
      ? 'tool'
      : mcpCategoryValue === 'resources' || mcpCategoryValue === 'resource'
        ? 'resource'
        : mcpCategoryValue === 'prompts' || mcpCategoryValue === 'prompt'
          ? 'prompt'
          : null;
  const totalSize = operation?.size || formatSize(requestSize.total + responseSize.total);
  const collapseToggleButton = (
    <Tooltip
      content={isCollapsed ? 'Expand request details' : 'Collapse request details'}
      side="top"
      sideOffset={4}
      asChild
    >
      <button
        type="button"
        onClick={() => setStoredCollapsedValue(isCollapsed ? 'false' : 'true')}
        aria-expanded={!isCollapsed}
        aria-controls={contentId}
        aria-label={isCollapsed ? 'Expand request details' : 'Collapse request details'}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-[var(--ui-action-border)] bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <RiArrowDownSLine
          className={`size-4 transition-transform duration-150 ${isCollapsed ? '-rotate-90' : 'rotate-0'}`}
          aria-hidden="true"
        />
      </button>
    </Tooltip>
  );
  const actionsBlock = (
    <RequestDetailActions
      hasTrace={hasTrace}
      traceHref={traceHref}
      onViewTrace={handleViewTrace}
      onDownload={handleDownloadOperation}
      onCopyCurl={handleCopyCurl}
      onCopyInspectrCurl={handleCopyInspectrCurl}
      onCopyOperation={handleCopyOperation}
      copiedCurl={copiedCurl}
      copiedOperation={copiedOperation}
      hasInspectrCurl={hasInspectrCurl}
      onReplay={handleReplay}
      replayTarget={replayTarget}
      onReplayTargetChange={setReplayTargetValue}
      hasProxy={hasProxy}
      replayed={replayed}
      onRefresh={onRefresh}
      isRefreshing={isRefreshing}
      allowExport={allowExport}
      allowReplay={allowReplay}
    />
  );
  const requestLine = (
    <div className="flex min-w-0 max-w-full items-center gap-2 font-sans text-base">
      <span className={`shrink-0 font-semibold ${getMethodTextClass(requestMethod)}`}>
        {requestMethod}
      </span>
      <h1
        className="m-0 min-w-0 truncate text-base font-semibold text-[rgb(18,75,197)]"
        title={requestPath}
      >
        {requestPath}
      </h1>
      <StatusBadge status={requestStatus} className="shrink-0" />
      <span className="shrink-0 font-sans text-caption text-muted-foreground">
        {requestStatusText}
      </span>
    </div>
  );
  const badgeLabelClass = requestDetailLabelVisibility(hasTrace);
  const protocolBadges = (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      {isMcpProtocol ? (
        <Tooltip
          content={mcpCategory ? `Inspect MCP ${mcpCategory} details` : 'Inspect MCP details'}
          side="top"
          sideOffset={4}
          asChild
        >
          <button
            type="button"
            className="inline-flex items-center gap-0 rounded-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={handleOpenMcp}
            aria-label={mcpCategory ? `Inspect MCP ${mcpCategory} details` : 'Inspect MCP details'}
          >
            <ProtocolBadge
              kind="mcp"
              className={mcpCategory ? 'rounded-r-none' : undefined}
              labelClassName={badgeLabelClass}
            />{' '}
            {mcpCategory ? (
              <ProtocolBadge
                kind={mcpCategory}
                className="rounded-l-none"
                labelClassName={badgeLabelClass}
              >
                {mcpCategory.toUpperCase()}
              </ProtocolBadge>
            ) : null}
          </button>
        </Tooltip>
      ) : isWebhookProtocol ? (
        <ProtocolBadge kind="webhook" />
      ) : isRestApiProtocol ? (
        <ProtocolBadge kind="api" />
      ) : null}
      {isSseProtocol ? (
        <Tooltip content="Inspect SSE events" side="top" sideOffset={4} asChild>
          <button
            type="button"
            className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setCurrentTab?.('response')}
          >
            <ProtocolBadge kind="sse" />
          </button>
        </Tooltip>
      ) : null}
      <AuthIndicator
        operation={operation}
        onClick={handleAuthIndicatorClick}
        labelClassName={badgeLabelClass}
      />
    </div>
  );

  return (
    <div className="relative shrink-0 border-b border-border pb-4 [container-type:inline-size] [container-name:requestdetail]">
      <div
        className={`flex min-w-0 flex-wrap items-center justify-between gap-3 ${isCollapsed ? 'pb-2' : ''}`}
      >
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-3 gap-y-2">
          {requestLine}
          {protocolBadges}
        </div>
        <div className="ml-auto flex min-w-0 flex-wrap items-center gap-1.5">
          {actionsBlock}
          {collapseToggleButton}
        </div>
      </div>
      <div id={contentId} hidden={isCollapsed} className="mt-2 min-w-0">
        <div className="flex min-w-0 items-center gap-1 text-caption text-muted-foreground">
          <span
            onClick={handleCopyUrl}
            className="min-w-0 truncate text-sm text-foreground"
            title={operation?.request?.url}
          >
            {operation?.request?.url}
          </span>
          <CopyButton textToCopy={operation.request.url} showLabel={false} />
        </div>
      </div>
      <div hidden={isCollapsed}>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-caption text-muted-foreground">
          <span>Received {receivedAt}</span>
          <span aria-hidden="true">·</span>
          <span>{operation?.timing?.duration ?? operation?.duration ?? 'N/A'} ms</span>
          <span aria-hidden="true">·</span>
          <span>{totalSize}</span>
          <Popover>
            <Tooltip
              content="Show request and response size breakdown"
              side="top"
              sideOffset={4}
              asChild
            >
              <PopoverTrigger
                type="button"
                aria-label="Show request and response size breakdown"
                className="inline-flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <InfoIcon />
              </PopoverTrigger>
            </Tooltip>
            <PopoverContent aria-label="Captured size" sideOffset={8} className="w-64">
              <div className="mb-2 text-caption font-semibold">Captured size</div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-caption">
                <span>Request headers</span>
                <span className="text-right font-mono">{formatSize(requestSize.headers)}</span>
                <span>Request body</span>
                <span className="text-right font-mono">{formatSize(requestSize.body)}</span>
                <span>Response headers</span>
                <span className="text-right font-mono">{formatSize(responseSize.headers)}</span>
                <span>Response body</span>
                <span className="text-right font-mono">{formatSize(responseSize.body)}</span>
              </div>
            </PopoverContent>
          </Popover>
          {operation?.meta?.proxy?.url ? (
            <Tooltip
              side="right"
              content={operation.meta.proxy.url}
              className="max-w-sm whitespace-normal break-all"
            >
              <span className="inline-flex items-center gap-1">
                Proxy <InfoIcon />
              </span>
            </Tooltip>
          ) : null}
        </div>
        {hasTags ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {tags.map((tag) => (
              <TagPill
                key={tag.token || tag.display}
                tag={tag}
                showRemove={allowTagEdit}
                onRemove={allowTagEdit ? () => handleRequestDeleteTag(tag) : undefined}
              />
            ))}
          </div>
        ) : null}
      </div>

      {/* Confirm delete single tag dialog */}
      <DialogDeleteConfirm
        open={allowTagEdit && Boolean(pendingTag)}
        isDeleting={isDeletingTag}
        error={deleteTagError}
        onCancel={handleCancelDeleteTag}
        onConfirm={handleConfirmDeleteTag}
        title="Remove tag from this operation?"
        description={
          pendingTag ? (
            <>
              This will remove the tag <span className="font-semibold">{pendingTag.display}</span>{' '}
              from this operation. This action cannot be undone.
            </>
          ) : (
            ''
          )
        }
        confirmLabel="Remove Tag"
      />

      {/* Toast Notifications */}
      {showCurlErrorToast && (
        <ToastNotification
          message="Failed to copy cURL command!"
          subMessage="Please try again."
          onClose={() => setShowCurlErrorToast(false)}
          type={'error'}
        />
      )}
      {showUrlToast && (
        <ToastNotification
          message="URL copied!"
          subMessage="The request URL has been copied to your clipboard."
          onClose={() => setShowUrlToast(false)}
        />
      )}
      {showReplayToast && (
        <ToastNotification
          message="Replay failed!"
          subMessage="Failed to replay the request. Please try again."
          onClose={() => setShowReplayToast(false)}
          type={'error'}
        />
      )}
    </div>
  );
};

export default RequestDetail;
