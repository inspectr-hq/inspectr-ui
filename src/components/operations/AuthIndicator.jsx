import React from 'react';
import { ProtocolBadge } from '../ui/operation-labels.jsx';
import { Tooltip } from '../ToolTip.jsx';
import { authenticationGuard, guardLabel, metadataRows } from '../../utils/inspectrMetadata.js';

export default function AuthIndicator({ operation, onClick, labelClassName }) {
  const guard = authenticationGuard(operation);
  const headers = metadataRows(operation?.request?.headers);
  const apiKeyHeader = headers.find(({ name }) =>
    String(name)
      .toLowerCase()
      .replace(/[^a-z]/g, '')
      .includes('apikey')
  );
  const authHeader = headers.find(({ name }) => String(name).toLowerCase() === 'authorization');
  const authorization = String(authHeader?.value || '').toLowerCase();
  const label = guard
    ? guardLabel(guard.name)
    : apiKeyHeader
      ? 'API Key'
      : authorization.startsWith('basic')
        ? 'Basic Auth'
        : authorization.startsWith('bearer')
          ? 'Bearer'
          : authorization
            ? 'Auth'
            : null;
  if (!label) return null;

  const badge = (
    <ProtocolBadge kind="authentication" labelClassName={labelClassName}>
      {label}
    </ProtocolBadge>
  );
  return onClick ? (
    <Tooltip content={`Inspect ${label}`} side="top" sideOffset={4} asChild>
      <button
        type="button"
        onClick={onClick}
        aria-label={`Inspect ${label}`}
        className="inline-flex rounded-[5px] outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        {badge}
      </button>
    </Tooltip>
  ) : (
    badge
  );
}
