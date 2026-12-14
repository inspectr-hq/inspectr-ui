import React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils.js';

const alertVariants = cva(
  'relative flex w-full items-start gap-3 rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground shadow-md',
  {
    variants: {
      variant: {
        default: 'border-border',
        destructive: 'border-destructive/50'
      }
    },
    defaultVariants: { variant: 'default' }
  }
);

const Alert = React.forwardRef(({ className, variant, role = 'alert', ...props }, ref) => (
  <div
    ref={ref}
    role={role}
    data-slot="alert"
    data-variant={variant || 'default'}
    className={cn(alertVariants({ variant }), className)}
    {...props}
  />
));
Alert.displayName = 'Alert';

const AlertTitle = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="alert-title"
    className={cn('min-w-0 flex-1 font-medium leading-5', className)}
    {...props}
  />
));
AlertTitle.displayName = 'AlertTitle';

const AlertDescription = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="alert-description"
    className={cn('mt-0.5 text-caption leading-4 text-muted-foreground', className)}
    {...props}
  />
));
AlertDescription.displayName = 'AlertDescription';

const AlertAction = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="alert-action"
    className={cn('ml-auto shrink-0', className)}
    {...props}
  />
));
AlertAction.displayName = 'AlertAction';

export { Alert, AlertAction, AlertDescription, AlertTitle, alertVariants };
