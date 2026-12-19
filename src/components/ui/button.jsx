import React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border font-sans font-medium outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-destructive disabled:pointer-events-none disabled:cursor-default disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:cursor-inherit',
  {
    variants: {
      variant: {
        default:
          'border-primary bg-primary text-primary-foreground hover:border-primary-emphasis hover:bg-primary-emphasis',
        secondary:
          'border-transparent bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground',
        outline: 'border-input bg-background text-foreground hover:bg-muted',
        ghost:
          'border-transparent bg-transparent text-secondary-foreground hover:bg-muted hover:text-foreground',
        destructiveOutline: 'border-input bg-background text-destructive hover:bg-error',
        destructive:
          'border-destructive bg-destructive text-destructive-foreground hover:opacity-90'
      },
      size: {
        default: 'h-control px-3 py-0 text-ui',
        sm: 'h-control-sm px-2 py-0 text-caption',
        lg: 'h-9 px-4 py-0 text-sm',
        icon: 'size-control p-0',
        'icon-sm': 'size-control-sm p-0'
      }
    },
    defaultVariants: { variant: 'default', size: 'default' }
  }
);

const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Component = asChild ? Slot : 'button';
    return (
      <Component
        ref={ref}
        data-slot="button"
        data-variant={variant || 'default'}
        data-size={size || 'default'}
        type={type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
export { Button, buttonVariants };
