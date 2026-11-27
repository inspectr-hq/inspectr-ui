// src/components/operations/RequestDetailsPanel.jsx
import React, { useEffect, useState } from 'react';
import RequestDetail from './RequestDetail';
import RequestContent from './RequestContent';
import ResponseContent from './ResponseContent';
import MetaContent from './MetaContent.jsx';
import McpContent from './McpContent.jsx';
import Terminal from '../Terminal';
import { RiExternalLinkLine } from '@remixicon/react';
import useInspectrStorage from '../../hooks/useInspectrStorage.jsx';
import useOperationDetails from '../../hooks/useOperationDetails.jsx';
import { isMcpOperation } from '../../utils/mcp.js';

// CSS for fade-in effect
const fadeInStyle = {
  opacity: 1,
  visibility: 'visible',
  transition: 'opacity 0.3s ease-in-out, visibility 0.3s ease-in-out'
};

const hiddenStyle = {
  opacity: 0,
  visibility: 'hidden',
  transition: 'opacity 0.3s ease-in-out, visibility 0.3s ease-in-out'
};

const RequestDetailsPanel = ({ operation, currentTab, setCurrentTab }) => {
  const [ingressEndpoint, setIngressEndpoint] = useInspectrStorage('ingressEndpoint', '');
  const [proxyEndpoint, setProxyEndpoint] = useInspectrStorage('proxyEndpoint', '');
  const [exposeValue] = useInspectrStorage('expose', 'false');
  const [requestDetailCollapsedValue] = useInspectrStorage('requestDetailCollapsed', 'false');
  const expose = exposeValue === 'true';
  const isRequestDetailCollapsed = requestDetailCollapsedValue === 'true';
  const [isLoaded, setIsLoaded] = useState(false);
  const { detailOperation, detailError, fetchDetail, isFetching } = useOperationDetails(
    operation?.id,
    operation
  );
  const [isManualRefresh, setIsManualRefresh] = useState(false);

  const extractHeaders = (input) => {
    if (!input) return [];
    if (Array.isArray(input)) return input;
    return Object.entries(input).map(([name, value]) => ({ name, value }));
  };

  const guardHeaders = extractHeaders(detailOperation?.meta?.inspectr?.guard);
  const directiveHeaders = extractHeaders(detailOperation?.meta?.inspectr?.directives);
  const hasInfo = guardHeaders.length > 0 || directiveHeaders.length > 0;
  const hasMcp = isMcpOperation(detailOperation);
  const hasTags =
    Array.isArray(detailOperation?.meta?.tags) && detailOperation.meta.tags.length > 0;
  // Offset breakdown:
  // expanded -> request-detail block (270px) + navbar (64px) = 334px base
  // expanded with tags adds ~48px => 382px
  // collapsed -> compact request-detail row + navbar, leaving more editor height
  const expandedOffset = hasTags ? 382 : 334;
  // compact request-detail row (~188px) + navbar (64px) = 252px
  const collapsedOffset = 252;
  const contentHeightOffset = isRequestDetailCollapsed ? collapsedOffset : expandedOffset;
  const contentMaxHeight = `max(calc(100vh - ${contentHeightOffset}px), 22rem)`;

  useEffect(() => {
    if (!detailOperation) return;
    if (!hasInfo && currentTab === 'meta') {
      setCurrentTab('request');
    }
  }, [hasInfo, currentTab, setCurrentTab]);

  useEffect(() => {
    if (!detailOperation) return;
    if (!hasMcp && currentTab === 'mcp') {
      setCurrentTab('request');
    }
  }, [hasMcp, currentTab, setCurrentTab]);

  useEffect(() => {
    // Set isLoaded to true after a short delay to ensure CSS transitions work properly
    const timer = setTimeout(() => {
      setIsLoaded(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isFetching) {
      setIsManualRefresh(false);
    }
  }, [isFetching]);

  useEffect(() => {
    setIsManualRefresh(false);
  }, [operation?.id]);

  if (operation && !detailOperation && isFetching) {
    return (
      <div
        className="flex h-96 min-h-full items-center justify-center rounded-inspectr-default border border-dashed border-inspectr-border bg-inspectr-background-muted px-6 py-10 text-sm text-inspectr-content dark:border-dark-inspectr-border dark:bg-dark-inspectr-background-muted dark:text-dark-inspectr-content"
        role="status"
      >
        Loading request details…
      </div>
    );
  }

  if (operation && !detailOperation && detailError) {
    return (
      <div
        className="flex h-96 min-h-full items-center justify-center rounded-inspectr-default border border-rose-200 bg-rose-50 px-6 py-10 text-center text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-900/20 dark:text-rose-300"
        role="alert"
      >
        Could not load request details: {detailError.message || 'Unexpected error'}
      </div>
    );
  }

  // Apply CSS-based solution to prevent flashing
  if (!operation) {
    return (
      <div
        className="h-96 min-h-full mb-20 flex flex-1 flex-col justify-center rounded-inspectr-default border border-inspectr-border bg-inspectr-background-muted px-6 py-10 dark:border-dark-inspectr-border dark:bg-dark-inspectr-background-muted"
        style={isLoaded ? fadeInStyle : hiddenStyle}
      >
        <div className="mx-auto text-center">
          <h4 className="text-inspectr-metric font-semibold text-inspectr-content-strong dark:text-dark-inspectr-content-strong font-[Inter] font-sans">
            Request Inspectr
          </h4>
          <p className="mt-3 max-w-xl text-inspectr-default leading-6 text-inspectr-content dark:text-dark-inspectr-content sm:text-base">
            Select a request from the list to view its details
          </p>
          <p className="max-w-xl text-inspectr-default leading-6 text-inspectr-content dark:text-dark-inspectr-content sm:text-base">
            or get started by making a request to{' '}
            {expose
              ? ingressEndpoint
                ? `"${ingressEndpoint}"`
                : 'the ingress endpoint'
              : proxyEndpoint
                ? `"${proxyEndpoint}"`
                : 'the proxy endpoint'}
            .
          </p>

          <Terminal endpoint={expose ? ingressEndpoint : proxyEndpoint} showCopyButton={true} />

          <div className="mt-8 sm:flex sm:items-center sm:justify-center sm:gap-x-3">
            <a
              href="https://inspectr.dev/docs"
              target="_blank"
              className="w-full whitespace-nowrap rounded-inspectr-small bg-inspectr-brand px-4 py-2 text-inspectr-default font-medium text-inspectr-brand-inverted shadow-inspectr-input hover:bg-inspectr-brand-emphasis dark:bg-dark-inspectr-brand dark:text-dark-inspectr-brand-inverted dark:shadow-dark-inspectr-input dark:hover:bg-dark-inspectr-brand-emphasis sm:w-fit"
            >
              View Documentation
            </a>
            <a
              href="https://inspectr.dev"
              target="_blank"
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-inspectr-small border border-inspectr-border bg-inspectr-background px-3 py-2 text-inspectr-default font-medium text-inspectr-brand shadow-inspectr-input hover:text-inspectr-brand-emphasis dark:border-dark-inspectr-border dark:bg-dark-inspectr-background dark:text-dark-inspectr-brand dark:shadow-dark-inspectr-input hover:dark:text-dark-inspectr-brand-emphasis sm:mt-0 sm:w-fit"
            >
              Visit Website
              <RiExternalLinkLine className="size-5 shrink-0" aria-hidden={true} />
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!detailOperation) {
    return null;
  }

  return (
    <div
      className="relative flex flex-col h-full min-h-0"
      style={isLoaded ? fadeInStyle : hiddenStyle}
    >
      <RequestDetail
        operation={detailOperation}
        setCurrentTab={setCurrentTab}
        onRefresh={() => {
          if (!operation?.id) return;
          setIsManualRefresh(true);
          fetchDetail(operation.id, { force: true });
        }}
        isRefreshing={isFetching && isManualRefresh}
      />

      {/* Tabs for Request, Response */}
      <div className="flex min-h-9 shrink-0 items-end gap-4 border-b border-border px-1">
        <button
          className={`relative min-h-9 border-b-2 px-1 font-sans text-caption font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            currentTab === 'request'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
          onClick={() => setCurrentTab('request')}
        >
          Request
        </button>
        <button
          className={`relative min-h-9 border-b-2 px-1 font-sans text-caption font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            currentTab === 'response'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
          onClick={() => setCurrentTab('response')}
        >
          Response
        </button>
        {hasInfo && (
          <button
            className={`relative min-h-9 border-b-2 px-1 font-sans text-caption font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              currentTab === 'meta'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setCurrentTab('meta')}
          >
            Info
          </button>
        )}
        {hasMcp && (
          <button
            className={`relative min-h-9 border-b-2 px-1 font-sans text-caption font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              currentTab === 'mcp'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setCurrentTab('mcp')}
          >
            MCP
          </button>
        )}
      </div>

      {/* Tab Content */}
      <div
        className="mt-2 min-h-0 flex-1 overflow-y-auto rounded-md border border-border bg-background p-3"
        style={{
          ...(isLoaded ? fadeInStyle : hiddenStyle),
          maxHeight: contentMaxHeight
        }}
      >
        {currentTab === 'request' ? (
          <RequestContent operation={detailOperation} />
        ) : currentTab === 'response' ? (
          <ResponseContent operation={detailOperation} />
        ) : currentTab === 'meta' && hasInfo ? (
          <MetaContent operation={detailOperation} />
        ) : currentTab === 'mcp' ? (
          <McpContent operation={detailOperation} />
        ) : null}
      </div>
    </div>
  );
};

export default RequestDetailsPanel;
