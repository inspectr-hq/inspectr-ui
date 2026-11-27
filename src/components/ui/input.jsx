import React from 'react';
import { cn } from '../../lib/utils';

const Input = React.forwardRef(({ className, type = 'text', ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    data-slot="input"
    className={cn(
      'flex h-control w-full min-w-0 rounded-md border border-input bg-background px-2.5 py-0 font-sans text-ui text-foreground outline-hidden transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-destructive aria-invalid:ring-destructive disabled:bg-muted disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';
export { Input };
