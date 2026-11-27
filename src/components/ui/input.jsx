import React from 'react';
import { cn } from '../../lib/utils';

const Input = React.forwardRef(({ className, type = 'text', ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    data-slot="input"
    className={cn(
      'flex w-full min-w-[10rem] rounded-lg border border-input bg-background px-3 py-2 text-sm text-secondary-foreground shadow-inspectr-input outline-hidden transition-colors placeholder:text-muted-foreground hover:bg-surface-muted focus:border-primary-subtle focus:ring-2 focus:ring-ring disabled:bg-muted disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';
export { Input };
