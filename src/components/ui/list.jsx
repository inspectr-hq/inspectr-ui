import React from 'react';
import { cn } from '../../lib/utils';

const List = React.forwardRef(({ className, ...props }, ref) => (
  <ul
    ref={ref}
    className={cn('w-full divide-y divide-border text-muted-foreground', className)}
    {...props}
  />
));
List.displayName = 'List';
const ListItem = React.forwardRef(({ className, ...props }, ref) => (
  <li
    ref={ref}
    className={cn('flex w-full items-center justify-between py-2 text-sm', className)}
    {...props}
  />
));
ListItem.displayName = 'ListItem';
export { List, ListItem };
