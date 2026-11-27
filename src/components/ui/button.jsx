import React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center whitespace-nowrap font-medium outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'rounded-lg border border-primary bg-primary text-primary-foreground shadow-inspectr-input hover:border-primary-emphasis hover:bg-primary-emphasis',
        secondary:
          'rounded-lg border border-border bg-secondary text-secondary-foreground shadow-inspectr-input hover:bg-accent',
        outline:
          'rounded-lg border border-primary bg-transparent text-primary shadow-inspectr-input hover:bg-primary-faint',
        ghost: 'rounded-lg text-primary hover:bg-accent',
        destructive:
          'rounded-lg border border-destructive bg-destructive text-destructive-foreground shadow-inspectr-input hover:opacity-90'
      },
      size: {
        default: 'px-4 py-2 text-sm',
        sm: 'px-2.5 py-1.5 text-xs',
        lg: 'px-4 py-2.5 text-lg',
        icon: 'size-9 p-2'
      }
    },
    defaultVariants: { variant: 'default', size: 'default' }
  }
);

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Component = asChild ? Slot : 'button';
  return (
    <Component
      ref={ref}
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
});
Button.displayName = 'Button';
export { Button, buttonVariants };
