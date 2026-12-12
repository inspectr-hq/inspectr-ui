import React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '../../lib/utils';

const Switch = React.forwardRef(({ className, checked, onCheckedChange, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    checked={checked}
    onCheckedChange={onCheckedChange}
    data-slot="switch"
    className={cn(
      'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-input bg-muted p-0.5 transition-colors data-[state=checked]:border-primary data-[state=checked]:bg-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none',
      className
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      aria-hidden="true"
      className={cn(
        'pointer-events-none block size-4 rounded-full bg-background shadow-sm transition-transform data-[state=checked]:translate-x-3.5 data-[state=unchecked]:translate-x-0 motion-reduce:transition-none'
      )}
    />
  </SwitchPrimitive.Root>
));
Switch.displayName = 'Switch';
export { Switch };
