import React from 'react';
import { cn } from '../../lib/utils';

// Presentation primitives retain existing text metrics during the dependency migration.
// Domain components own the heading level through `as`.
const Text = React.forwardRef(({ as: Component = 'p', className, ...props }, ref) => (
  <Component
    ref={ref}
    className={cn('font-sans text-ui text-muted-foreground', className)}
    {...props}
  />
));
Text.displayName = 'Text';

const Heading = React.forwardRef(({ as: Component = 'p', className, ...props }, ref) => (
  <Component
    ref={ref}
    className={cn('font-sans text-section font-semibold text-foreground', className)}
    {...props}
  />
));
Heading.displayName = 'Heading';

const Metric = React.forwardRef(({ as: Component = 'p', className, ...props }, ref) => (
  <Component
    ref={ref}
    className={cn('text-3xl font-semibold text-foreground', className)}
    {...props}
  />
));
Metric.displayName = 'Metric';

export { Text, Heading, Metric };
