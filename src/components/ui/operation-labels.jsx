import React from 'react';
import { RiPulseLine } from '@remixicon/react';
import { Badge } from './badge';
import { cn } from '../../lib/utils';
import mcpIcon from '../../assets/icons/mcp.svg';
import apiIcon from '../../assets/icons/braces.svg';
import webhookIcon from '../../assets/icons/webhook.svg';
import toolIcon from '../../assets/icons/hammer.svg';
import resourceIcon from '../../assets/icons/file.svg';
import promptIcon from '../../assets/icons/message-square.svg';
import serverIcon from '../../assets/icons/server.svg';
import shieldCheckIcon from '../../assets/icons/shield-check.svg';

const methodClasses = {
  GET: 'text-method-get',
  HEAD: 'text-method-get',
  OPTIONS: 'text-method-get',
  POST: 'text-method-post',
  PUT: 'text-method-post',
  PATCH: 'text-method-patch',
  DELETE: 'text-method-delete'
};
export function MethodLabel({ method, className }) {
  const label = String(method || '').toUpperCase();
  return (
    <span
      className={cn(
        'font-mono text-caption font-semibold',
        methodClasses[label] || 'text-secondary-foreground',
        className
      )}
    >
      {label}
    </span>
  );
}

export function StatusBadge({ status, ...props }) {
  const code = Number(status);
  const variant =
    code >= 500 ? 'destructive' : code >= 300 ? 'warning' : code >= 200 ? 'success' : 'secondary';
  return (
    <Badge variant={variant} size="xs" {...props}>
      {status}
    </Badge>
  );
}

function AssetIcon({ src, className }) {
  return (
    <span
      aria-hidden="true"
      className={cn('size-3 shrink-0 bg-current', className)}
      style={{
        mask: `url("${src}") center / contain no-repeat`,
        WebkitMask: `url("${src}") center / contain no-repeat`
      }}
    />
  );
}

const protocols = {
  system: { label: 'System', variant: 'secondary', asset: serverIcon },
  api: { label: 'API', variant: 'secondary', asset: apiIcon },
  webhook: { label: 'Webhook', variant: 'stream', asset: webhookIcon },
  mcp: { label: 'MCP', variant: 'protocol', asset: mcpIcon },
  tool: { label: 'Tool', variant: 'mcp-tool', asset: toolIcon },
  resource: { label: 'Resource', variant: 'mcp-resource', asset: resourceIcon },
  prompt: { label: 'Prompt', variant: 'mcp-prompt', asset: promptIcon },
  sse: { label: 'SSE', variant: 'stream', icon: RiPulseLine },
  authentication: { label: 'Guard Token', variant: 'authentication', asset: shieldCheckIcon }
};

export function ProtocolIcon({ kind, className }) {
  const entry = protocols[kind] || protocols.system;
  const Icon = entry.icon;
  return entry.asset ? (
    <AssetIcon src={entry.asset} className={className} />
  ) : (
    <Icon aria-hidden="true" className={className} />
  );
}

export function ProtocolBadge({ kind, children, className, ...props }) {
  const entry = protocols[kind] || protocols.api;
  const Icon = entry.icon;
  return (
    <Badge
      variant={entry.variant}
      size="xs"
      className={cn('min-h-6 rounded-[5px] px-2 py-0.5 text-xs leading-4 font-medium', className)}
      {...props}
    >
      {entry.asset ? <AssetIcon src={entry.asset} /> : <Icon aria-hidden="true" />}
      {children ?? entry.label}
    </Badge>
  );
}
