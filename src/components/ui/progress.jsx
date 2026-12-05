import React from 'react';
import * as ProgressPrimitive from '@radix-ui/react-progress';
import { badgeTones } from '../../lib/badge-tones';
import { cn } from '../../lib/utils';

const Progress = React.forwardRef(
  ({ className, value = 0, tone = 'blue', style, ...props }, ref) => (
    <ProgressPrimitive.Root
      ref={ref}
      value={value}
      className={cn('ui-progress relative h-2 w-full overflow-hidden rounded-full', className)}
      style={{ '--progress-rgb': badgeTones[tone]?.['--badge-rgb'], ...style }}
      {...props}
    >
      <ProgressPrimitive.Indicator
        className="h-full rounded-full bg-[rgb(var(--progress-rgb))]"
        style={{ width: `${value}%` }}
      />
    </ProgressPrimitive.Root>
  )
);
Progress.displayName = 'Progress';
export { Progress };
