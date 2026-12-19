import React from 'react';
import { Badge } from '../ui/badge.jsx';

export default function FieldTypeBadge({ type }) {
  const name = typeof type === 'string' && type.trim() ? type.trim() : 'unknown';
  return (
    <Badge
      variant="outline"
      size="xs"
      className="bg-muted text-muted-foreground font-mono font-medium"
    >
      {name}
    </Badge>
  );
}
