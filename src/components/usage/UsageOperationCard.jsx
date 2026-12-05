import React, { useId } from 'react';
import { RiArrowRightUpLine, RiArrowLeftDownLine, RiPulseLine } from '@remixicon/react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import UsageSourceBar from './UsageSourceBar';
import { formatCount } from './usageModel';
import '../../styles/usage.css';

const icons = { requests: RiArrowRightUpLine, responses: RiArrowLeftDownLine, frames: RiPulseLine };

export default function UsageOperationCard({ title, kind, total, proxy, ingress }) {
  const id = useId();
  const Icon = icons[kind] || RiPulseLine;
  return (
    <Card className="usage-operation-card" data-kind={kind} aria-labelledby={id}>
      <CardHeader className="usage-operation-heading">
        <div>
          <CardTitle id={id}>{title}</CardTitle>
          <p className="usage-operation-total">{formatCount(total)}</p>
        </div>
        <span className="usage-operation-icon" aria-hidden="true">
          <Icon />
        </span>
      </CardHeader>
      <CardContent>
        <UsageSourceBar name={title} proxy={proxy} ingress={ingress} />
      </CardContent>
    </Card>
  );
}
