import React from 'react';
import { Badge } from '../ui/badge';
export default function StatusBadge({ status }) {
  const code = status == null ? null : Number(status);
  const variant =
    code >= 500
      ? 'destructive'
      : code >= 400
        ? 'warning'
        : code >= 300
          ? 'protocol'
          : code >= 200
            ? 'success'
            : 'secondary';
  return (
    <Badge variant={variant} className="insights-status">
      {status ?? 'Unavailable'}
    </Badge>
  );
}
