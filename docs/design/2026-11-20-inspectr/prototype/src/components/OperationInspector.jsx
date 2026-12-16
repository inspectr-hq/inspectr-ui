import { useEffect, useState } from 'react';
import {
  Network,
  Globe,
  FileJson,
  Download,
  Copy,
  ChevronDown,
  ChevronUp,
  Play,
  RefreshCw,
  Info,
  Shield,
  X,
  ArrowLeft,
  Braces,
  Webhook,
  Radio,
  ShieldCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Popover, PopoverContent, PopoverTrigger, PopoverTitle } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { IconButton, Status, copyText, download } from './patterns';
import { PayloadSections, KeyValues } from './PayloadSections';
import { McpDetails } from './McpDetails';
import { MetadataDetails, inspectrMetadata, guardLabel } from './MetadataDetails';
import { pretty } from '@/fixtures';
import { McpCategoryBadge } from './McpCategoryBadge';
import { McpIcon } from './McpIcon';
import { TraceIcon } from './TraceIcon';
import { formatOperationDate } from '@/operationDates';
import { toast } from 'sonner';
export function OperationInspector({ model: m, confirm }) {
  const op = m.selected;
  const [collapsed, setCollapsed] = useState(false);
  const initialTab =
    new URLSearchParams(location.search).get('fixture') === 'reference'
      ? 'request'
      : op.protocol === 'mcp'
        ? 'mcp'
        : op.protocol === 'sse'
          ? 'response'
          : 'request';
  const [tab, setTab] = useState(initialTab);
  const [pending, setPending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    setTab(initialTab);
    setCollapsed(false);
  }, [op.id, initialTab]);
  async function replay(target = 'original') {
    setPending(true);
    await new Promise((resolve) => setTimeout(resolve, 450));
    setPending(false);
    toast.success('Replay simulated', {
      description:
        'Sample ' +
        op.status +
        ' response from ' +
        (target === 'proxy' ? 'Inspectr proxy' : new URL(op.url).host) +
        '. No request was sent.'
    });
  }
  async function refresh() {
    setRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 350));
    setRefreshing(false);
    toast.success('Operation refreshed', { description: 'Showing the captured sample.' });
  }
  function curl(proxy = false) {
    const url = proxy ? 'https://proxy.inspectr.test' + op.path : op.url;
    return (
      'curl -X ' +
      op.method +
      " '" +
      url +
      "'" +
      (op.body
        ? " -H 'Content-Type: application/json' --data '" +
          JSON.stringify(op.body).replaceAll("'", "'\\''") +
          "'"
        : '')
    );
  }
  const captured = inspectrMetadata(op);
  const hasMetadata = captured.guard.length > 0 || captured.directives.length > 0;
  const authentication = captured.guard.map((row) => guardLabel(row.name)).find(Boolean);
  const mcpCategory =
    op.meta?.mcp?.category ||
    (op.body?.method === 'tools/call' ? 'tool' : op.body?.method?.split('/')[0] || 'mcp');
  const isWebhook = op.kind === 'webhook' || op.tags.includes('source:webhook');
  const requestBytes = new TextEncoder().encode(pretty(op.body) || '').length;
  const responseBytes = new TextEncoder().encode(pretty(op.response) || '').length;
  return (
    <section className="operation-inspector" aria-label="Selected operation">
      <Button variant="ghost" className="mobile-back" onClick={() => m.setMobileDetail(false)}>
        <ArrowLeft data-icon="inline-start" />
        Back to operations
      </Button>
      <div className="operation-summary" data-collapsed={collapsed}>
        <div className="operation-heading">
          <div className="operation-identity">
            <span className="http-method" data-method={op.method}>
              {op.method}
            </span>
            <h1 title={op.path}>{op.path}</h1>
            <Status value={op.status} />
            <span className="status-text">{op.statusText}</span>
          </div>
          <div className="operation-actions">
            {op.trace && (
              <Button
                variant="outline"
                className="trace-action"
                aria-label="View trace"
                onClick={() => m.setTracing(true)}
              >
                <TraceIcon data-icon="inline-start" />
                Trace
              </Button>
            )}
            <IconButton
              label="Export operation JSON"
              icon={Download}
              onClick={() => download(op, op.id + '.json')}
            />
            <div className="split-action">
              <Button
                variant="outline"
                aria-label="Copy cURL"
                onClick={() => copyText(curl(), 'cURL copied')}
              >
                <Copy data-icon="inline-start" />
                <span className="action-label">Copy cURL</span>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <IconButton label="Copy options" icon={ChevronDown} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="request-action-menu">
                  <DropdownMenuGroup>
                    <DropdownMenuItem onSelect={() => copyText(curl(true), 'Proxy cURL copied')}>
                      <Network aria-hidden="true" />
                      Copy proxy cURL
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => copyText(JSON.stringify(op, null, 2), 'Operation copied')}
                    >
                      <FileJson aria-hidden="true" />
                      Copy operation JSON
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className="split-action primary-split">
              <Button aria-label="Replay request" disabled={pending} onClick={() => replay()}>
                <Play data-icon="inline-start" />
                <span className="action-label">{pending ? 'Replaying' : 'Replay'}</span>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <IconButton
                    label="Replay targets"
                    icon={ChevronDown}
                    disabled={pending}
                    variant="default"
                  />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="request-action-menu">
                  <DropdownMenuGroup>
                    <DropdownMenuItem onSelect={() => replay('original')}>
                      <Globe aria-hidden="true" />
                      Original host
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => replay('proxy')}>
                      <Network aria-hidden="true" />
                      Inspectr proxy
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <IconButton
              label="Refresh operation"
              icon={RefreshCw}
              disabled={refreshing}
              onClick={refresh}
            />
            <IconButton
              label={collapsed ? 'Expand request details' : 'Collapse request details'}
              icon={collapsed ? ChevronDown : ChevronUp}
              onClick={() => setCollapsed(!collapsed)}
            />
          </div>
        </div>
        <div className="url-badges">
          {!collapsed && (
            <div className="operation-url">
              <span title={op.url}>{op.url}</span>
              <IconButton
                variant="ghost"
                label="Copy request URL"
                icon={Copy}
                onClick={() => copyText(op.url, 'URL copied')}
              />
            </div>
          )}
          <div className="protocol-badges">
            {op.protocol === 'mcp' && (
              <button
                className="badge-button"
                onClick={() => setTab('mcp')}
                title="Inspect MCP details"
              >
                <Badge variant="protocol">
                  <McpIcon />
                  MCP
                </Badge>
                <McpCategoryBadge method={op.body?.method} category={mcpCategory}>
                  {mcpCategory.toUpperCase()}
                </McpCategoryBadge>
              </button>
            )}
            {op.protocol === 'http' && (
              <Badge variant={isWebhook ? 'stream' : 'secondary'}>
                {isWebhook ? (
                  <Webhook className="protocol-icon" aria-hidden="true" />
                ) : (
                  <Braces className="protocol-icon" aria-hidden="true" />
                )}
                {isWebhook ? 'Webhook' : 'API'}
              </Badge>
            )}
            {(op.protocol === 'sse' || op.frames?.length > 0) && (
              <button
                className="badge-button"
                title="Inspect SSE events"
                onClick={() => setTab('response')}
              >
                <Badge variant="stream">
                  <Radio className="protocol-icon" aria-hidden="true" />
                  SSE
                </Badge>
              </button>
            )}
            {authentication && (
              <button
                className="badge-button"
                onClick={() => setTab('metadata')}
                aria-label={'Inspect ' + authentication}
              >
                <Badge variant="authentication">
                  <ShieldCheck className="protocol-icon" aria-hidden="true" />
                  {authentication.toUpperCase()}
                </Badge>
              </button>
            )}
          </div>
        </div>
        {!collapsed && (
          <>
            <div className="operation-metadata">
              <span>
                Received {formatOperationDate(op)}, {op.time}
              </span>
              <span className="metadata-dot">·</span>
              <span>{op.duration} ms</span>
              <span className="metadata-dot">·</span>
              <span>{op.size}</span>
              <Popover>
                <PopoverTrigger asChild>
                  <IconButton variant="ghost" label="Size breakdown" icon={Info} />
                </PopoverTrigger>
                <PopoverContent>
                  <PopoverTitle>Captured size</PopoverTitle>
                  <KeyValues
                    items={[
                      { name: 'Request headers', value: '116 B' },
                      { name: 'Request body', value: requestBytes + ' B' },
                      { name: 'Response headers', value: '124 B' },
                      { name: 'Response body', value: responseBytes + ' B' }
                    ]}
                    empty=""
                  />
                </PopoverContent>
              </Popover>
              {authentication && (
                <IconButton
                  variant="ghost"
                  label={'Inspect ' + authentication + ' metadata'}
                  icon={Shield}
                  onClick={() => setTab('metadata')}
                />
              )}
            </div>
            <div className="operation-tags">
              {op.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="tag">
                  {tag}
                  <button
                    aria-label={'Remove tag ' + tag}
                    onClick={() =>
                      confirm({
                        title: 'Remove tag?',
                        description: tag + ' will be removed from this operation.',
                        onConfirm: () => m.removeTag(tag)
                      })
                    }
                  >
                    <X />
                  </button>
                </Badge>
              ))}
            </div>
          </>
        )}
      </div>
      <Tabs value={tab} onValueChange={setTab} className="inspector-tabs">
        <TabsList variant="line" aria-label="Operation details">
          <TabsTrigger value="request">Request</TabsTrigger>
          <TabsTrigger value="response">Response</TabsTrigger>
          {op.protocol === 'mcp' && <TabsTrigger value="mcp">MCP</TabsTrigger>}
          {hasMetadata && <TabsTrigger value="metadata">Metadata</TabsTrigger>}
        </TabsList>
        <TabsContent value="request">
          <PayloadSections key={op.id + '-request'} operation={op} />
        </TabsContent>
        <TabsContent value="response">
          <PayloadSections key={op.id + '-response'} operation={op} response />
        </TabsContent>
        {op.protocol === 'mcp' && (
          <TabsContent value="mcp">
            <McpDetails key={op.id} operation={op} />
          </TabsContent>
        )}
        {hasMetadata && (
          <TabsContent value="metadata">
            <MetadataDetails key={op.id} operation={op} />
          </TabsContent>
        )}
      </Tabs>
    </section>
  );
}
