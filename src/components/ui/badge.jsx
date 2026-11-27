import React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';
import { badgeTones } from '../../lib/badge-tones';

const badgeVariants = cva(
  'inline-flex w-max shrink-0 cursor-default items-center justify-center rounded-md ring-1 ring-inset',
  {
    variants: {
      variant: {
        soft: 'bg-badge text-badge-foreground ring-badge-border',
        outline: 'bg-transparent text-foreground ring-border',
        secondary: 'bg-secondary text-secondary-foreground ring-transparent',
        destructive: 'bg-destructive text-destructive-foreground ring-transparent'
      },
      size: {
        xs: 'px-2 py-0.5 text-xs',
        sm: 'px-2.5 py-0.5 text-sm',
        md: 'px-3 py-0.5',
        lg: 'px-3.5 py-0.5 text-lg',
        xl: 'px-4 py-1 text-xl'
      }
    },
    defaultVariants: { variant: 'soft', size: 'sm' }
  }
);

const Badge = React.forwardRef(
  ({ className, variant, size, tone, style, children, ...props }, ref) => (
    <span
      ref={ref}
      data-slot="badge"
      data-tone={tone || undefined}
      className={cn(badgeVariants({ variant, size }), className)}
      style={{ ...badgeTones[tone], ...style }}
      {...props}
    >
      <span className="whitespace-nowrap">{children}</span>
    </span>
  )
);
Badge.displayName = 'Badge';

export { Badge, badgeVariants };
