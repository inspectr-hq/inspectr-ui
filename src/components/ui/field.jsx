import React from 'react';
import { cn } from '../../lib/utils';

export function FieldGroup({ className, ...props }) {
  return (
    <div data-slot="field-group" className={cn('flex flex-col gap-4', className)} {...props} />
  );
}
export function Field({ className, ...props }) {
  return (
    <div data-slot="field" className={cn('flex min-w-0 flex-col gap-1.5', className)} {...props} />
  );
}
export function FieldLabel({ className, ...props }) {
  return (
    <label
      data-slot="field-label"
      className={cn('text-ui font-medium text-foreground', className)}
      {...props}
    />
  );
}
export function FieldDescription({ className, ...props }) {
  return (
    <p
      data-slot="field-description"
      className={cn('text-caption text-muted-foreground', className)}
      {...props}
    />
  );
}
