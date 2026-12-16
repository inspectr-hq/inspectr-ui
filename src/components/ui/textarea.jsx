import React from 'react';
import { cn } from '../../lib/utils';
import { inputStyles } from './input';

const Textarea = React.forwardRef(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    data-slot="textarea"
    className={cn(inputStyles, 'block min-h-16 px-2.5 py-1.5', className)}
    {...props}
  />
));
Textarea.displayName = 'Textarea';
export { Textarea };
