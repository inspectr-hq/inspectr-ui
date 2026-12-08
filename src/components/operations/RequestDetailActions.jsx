import React from 'react';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { Button } from '../ui/button.jsx';
import { Tooltip } from '../ToolTip.jsx';

const SplitLeftClasses = 'h-8 rounded-r-none border-r-0 pl-2 pr-2.5 text-[13px] leading-[1.42857]';
const TraceButtonClasses =
  'h-8 border-primary/25 bg-primary/5 pl-2 pr-2.5 text-[13px] leading-[1.42857] text-primary hover:bg-primary/10';

const CheckIcon = ({ className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={`h-4 w-4 ${className}`}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
  </svg>
);

const DownloadIcon = () => (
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
      d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M7.5 10.5L12 15m0 0l4.5-4.5M12 15V3"
    />
  </svg>
);

const ReplayIcon = ({ className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.7}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`size-4 ${className}`}
    aria-hidden="true"
  >
    <path d="m8 5 11 7-11 7V5Z" />
  </svg>
);

const RefreshIcon = ({ className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.7}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`size-4 ${className}`}
    aria-hidden="true"
  >
    <path d="M3 11a9 9 0 0 1 15-6l3 3M21 3v5h-5M21 13a9 9 0 0 1-15 6l-3-3M3 21v-5h5" />
  </svg>
);

const TraceIcon = ({ className = '', ...props }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M10 6h8" />
    <path d="M12 16h6" />
    <path d="M3 3v16a2 2 0 0 0 2 2h16" />
    <path d="M8 11h7" />
  </svg>
);

const CurlIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth="1.5"
    stroke="currentColor"
    className="h-4 w-4"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="m6.75 7.5 3 2.25-3 2.25m4.5 0h3m-9 8.25h13.5A2.25 2.25 0 0 0 21 18V6a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 6v12a2.25 2.25 0 0 0 2.25 2.25Z"
    />
  </svg>
);

const OperationIcon = ({ className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.7}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`size-4 ${className}`}
    aria-hidden="true"
  >
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <path d="M14 2v6h6M10 12l-2 2 2 2M14 12l2 2-2 2" />
  </svg>
);

const ChevronDownIcon = ({ className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.7}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`size-4 ${className}`}
    aria-hidden="true"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export default function RequestDetailActions({
  hasTrace = false,
  traceHref = null,
  onViewTrace,
  onDownload,
  onCopyCurl,
  onCopyInspectrCurl,
  onCopyOperation,
  copiedCurl = false,
  copiedOperation = false,
  hasInspectrCurl = false,
  onReplay,
  replayTarget = 'original',
  onReplayTargetChange,
  hasProxy = false,
  replayed = false,
  onRefresh,
  isRefreshing = false,
  allowExport = true,
  allowReplay = true
}) {
  const isCopied = copiedCurl;
  const showRefresh = typeof onRefresh === 'function';
  const isOriginalReplay = replayTarget === 'original';
  const replayTargetLabel = isOriginalReplay ? 'Replay to original host' : 'Replay via Inspectr';
  const labelClass = hasTrace
    ? 'text-[13px] leading-[1.42857] hidden [@container(min-width:900px)]:inline'
    : 'text-[13px] leading-[1.42857] hidden [@container(min-width:520px)]:inline';

  return (
    <div className="request-detail-actions flex flex-wrap items-center gap-1.5">
      {hasTrace ? (
        <Tooltip content="View trace" side="top" sideOffset={4} asChild>
          <Button asChild variant="outline" size="default" className={TraceButtonClasses}>
            <a
              href={traceHref || '#traces'}
              aria-label="View trace"
              onClick={(event) => {
                if (typeof onViewTrace !== 'function') return;
                if (traceHref && window.location.hash === traceHref) {
                  event.preventDefault();
                  onViewTrace();
                }
              }}
            >
              <TraceIcon className="h-4 w-4" />
              <span className={labelClass}>Trace</span>
            </a>
          </Button>
        </Tooltip>
      ) : null}
      {allowExport ? (
        <Tooltip content="Export as JSON" side="top" sideOffset={4} asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 border-[var(--ui-action-border)]"
            onClick={onDownload}
            aria-label="Export as JSON"
          >
            <DownloadIcon />
          </Button>
        </Tooltip>
      ) : null}
      <div className="flex items-center gap-1">
        <Tooltip content={isCopied ? 'cURL copied' : 'Copy cURL'} side="top" sideOffset={4} asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 border-[var(--ui-action-border)]"
            onClick={onCopyCurl}
            aria-label="Copy cURL"
          >
            {isCopied ? <CheckIcon /> : <CurlIcon />}
          </Button>
        </Tooltip>
        {hasInspectrCurl ? (
          <Tooltip content="Copy proxy cURL" side="top" sideOffset={4} asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8 border-[var(--ui-action-border)]"
              onClick={onCopyInspectrCurl}
              aria-label="Copy proxy cURL"
            >
              <CurlIcon />
            </Button>
          </Tooltip>
        ) : null}
        <Tooltip
          content={copiedOperation ? 'Operation JSON copied' : 'Copy operation JSON'}
          side="top"
          sideOffset={4}
          asChild
        >
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 border-[var(--ui-action-border)]"
            onClick={onCopyOperation}
            aria-label={copiedOperation ? 'Operation JSON copied' : 'Copy operation JSON'}
          >
            <span
              className="relative inline-flex size-4 items-center justify-center"
              aria-hidden="true"
            >
              <OperationIcon
                className={`absolute transition-all duration-150 ease-out motion-reduce:transition-none ${copiedOperation ? 'scale-75 opacity-0' : 'scale-100 opacity-100'}`}
              />
              <CheckIcon
                className={`absolute transition-all duration-150 ease-out motion-reduce:transition-none ${copiedOperation ? 'scale-100 opacity-100' : 'scale-75 opacity-0'}`}
              />
            </span>
          </Button>
        </Tooltip>
      </div>
      {allowReplay ? (
        <div className="relative flex">
          <Tooltip
            content={replayed ? 'Request replayed' : 'Replay request'}
            side="top"
            sideOffset={4}
            asChild
          >
            <Button
              type="button"
              variant="default"
              size="default"
              onClick={onReplay}
              className={SplitLeftClasses}
              aria-label={replayTargetLabel}
            >
              {replayed ? <CheckIcon /> : <ReplayIcon />}
              <span className={labelClass}>{replayed ? 'Replayed' : 'Replay'}</span>
            </Button>
          </Tooltip>
          <Menu>
            <Tooltip content="Replay targets" side="top" sideOffset={4} asChild>
              <MenuButton
                className="inline-flex h-8 w-7 items-center justify-center rounded-r-md rounded-l-none border border-transparent border-l-white/30 bg-primary text-primary-foreground hover:bg-primary-emphasis focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Select replay target"
              >
                <ChevronDownIcon />
              </MenuButton>
            </Tooltip>
            <MenuItems className="absolute right-0 top-full z-20 mt-1 w-48 rounded-md border border-border bg-popover p-1 text-caption text-popover-foreground shadow-lg focus:outline-hidden">
              <MenuItem>
                <button
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 data-[focus]:bg-accent data-[focus]:text-accent-foreground"
                  onClick={() => onReplayTargetChange?.('original')}
                >
                  {isOriginalReplay ? <CheckIcon /> : null}
                  Replay to host
                </button>
              </MenuItem>
              <MenuItem disabled={!hasProxy}>
                <button
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 data-[focus]:bg-accent data-[focus]:text-accent-foreground data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50"
                  onClick={() => onReplayTargetChange?.('proxy')}
                  disabled={!hasProxy}
                >
                  {!isOriginalReplay ? <CheckIcon /> : null}
                  Replay via Inspectr {hasProxy ? '' : ' (unavailable)'}
                </button>
              </MenuItem>
            </MenuItems>
          </Menu>
        </div>
      ) : null}
      {showRefresh ? (
        <Tooltip
          content={isRefreshing ? 'Refreshing operation' : 'Refresh operation'}
          side="top"
          sideOffset={4}
          asChild
        >
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 border-[var(--ui-action-border)]"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh operation"
          >
            <RefreshIcon className={isRefreshing ? 'animate-spin' : ''} />
          </Button>
        </Tooltip>
      ) : null}
    </div>
  );
}
