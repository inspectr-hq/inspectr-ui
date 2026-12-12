import React from 'react';
import { RiVipCrown2Line, RiOpenSourceLine, RiKey2Line, RiQuestionLine } from '@remixicon/react';
import { Badge } from '../ui/badge';

export default function LicensePlanBadge({ plan }) {
  const label = typeof plan === 'string' ? plan.trim() : '';
  const key = label.toLowerCase().replace(/[\s_-]/g, '');
  const pro = ['pro', 'paid', 'professional'].includes(key);
  const openSource = ['opensource', 'oss'].includes(key);
  const Icon = pro
    ? RiVipCrown2Line
    : openSource
      ? RiOpenSourceLine
      : label
        ? RiKey2Line
        : RiQuestionLine;

  return (
    <Badge size="toolbar" tone={pro ? 'amber' : openSource ? 'teal' : 'slate'}>
      <Icon aria-hidden="true" />
      {pro ? 'Pro' : openSource ? 'Open Source' : label || 'Plan unavailable'}
    </Badge>
  );
}
