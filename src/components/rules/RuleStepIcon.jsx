import React from 'react';
import { RiArrowDownLine, RiFilter3Line, RiPlayCircleLine } from '@remixicon/react';

const icons = { event: RiArrowDownLine, condition: RiFilter3Line, action: RiPlayCircleLine };
export default function RuleStepIcon({ variant }) {
  const Icon = icons[variant] || RiPlayCircleLine;
  return (
    <span className={`rule-step-icon rule-step-icon-${variant}`} aria-hidden="true">
      <Icon />
    </span>
  );
}
