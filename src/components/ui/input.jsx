import React from 'react';
import { cn } from '../../lib/utils';

export const inputStyles =
  'w-full min-w-0 rounded-md border border-input bg-background font-sans text-ui font-normal text-foreground outline-hidden transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-destructive aria-invalid:ring-destructive disabled:bg-muted disabled:opacity-50';

const Input = React.forwardRef(({ className, type = 'text', ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    data-slot="input"
    className={cn(inputStyles, 'flex h-control px-2.5 py-0', className)}
    {...props}
  />
));
Input.displayName = 'Input';
export { Input };
