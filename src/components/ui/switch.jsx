import React from 'react';
import { Switch as SwitchPrimitive } from '@headlessui/react';
import { cn } from '../../lib/utils';

const Switch = React.forwardRef(({ className, checked, onCheckedChange, ...props }, ref) => (
  <SwitchPrimitive
    ref={ref}
    checked={checked}
    onChange={onCheckedChange}
    data-slot="switch"
    className={cn(
      'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-input bg-muted p-0.5 transition-colors data-[checked]:border-primary data-[checked]:bg-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none',
      className
    )}
    {...props}
  >
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none block size-4 rounded-full bg-background shadow-sm transition-transform motion-reduce:transition-none',
        checked ? 'translate-x-3.5' : 'translate-x-0'
      )}
    />
  </SwitchPrimitive>
));
Switch.displayName = 'Switch';
export { Switch };
