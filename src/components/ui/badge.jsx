import React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';
import { badgeTones } from '../../lib/badge-tones';

const badgeVariants = cva(
  'inline-flex w-max max-w-full shrink-0 cursor-default items-center justify-center gap-1 whitespace-nowrap rounded-sm font-sans font-medium tabular-nums ring-1 ring-inset [&_svg]:size-3 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        soft: 'bg-badge text-badge-foreground ring-badge-border',
        outline: 'bg-transparent text-foreground ring-border',
        secondary: 'bg-secondary text-secondary-foreground ring-transparent',
        destructive: 'bg-error text-error-foreground ring-transparent',
        success: 'bg-success text-success-foreground ring-transparent',
        warning: 'bg-warning text-warning-foreground ring-transparent',
        'status-info': 'bg-status-info text-status-info-foreground ring-transparent',
        'status-redirect': 'bg-status-redirect text-status-redirect-foreground ring-transparent',
        protocol: 'bg-protocol text-protocol-foreground ring-transparent',
        authentication: 'bg-authentication text-authentication-foreground ring-transparent',
        stream: 'bg-stream text-stream-foreground ring-transparent',
        'mcp-tool': 'bg-mcp-tool text-mcp-tool-foreground ring-transparent',
        'mcp-resource': 'bg-mcp-resource text-mcp-resource-foreground ring-transparent',
        'mcp-prompt': 'bg-mcp-prompt text-mcp-prompt-foreground ring-transparent'
      },
      size: {
        xs: 'px-1.5 py-0.5 text-caption',
        sm: 'px-2 py-0.5 text-caption',
        toolbar: 'h-6 rounded px-2 py-0 text-caption',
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
      data-variant={variant || 'soft'}
      data-tone={tone || undefined}
      className={cn(badgeVariants({ variant, size }), className)}
      style={{ ...badgeTones[tone], ...style }}
      {...props}
    >
      <span className="inline-flex items-center gap-1 whitespace-nowrap">{children}</span>
    </span>
  )
);
Badge.displayName = 'Badge';

export { Badge, badgeVariants };
