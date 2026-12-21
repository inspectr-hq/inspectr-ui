import React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '../../lib/utils';

const Tabs = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Root ref={ref} className={cn('w-full', className)} {...props} />
));
Tabs.displayName = 'Tabs';
const TabsList = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    data-slot="tabs-list"
    className={cn(
      'flex min-w-0 justify-start gap-4 overflow-x-auto border-b border-border',
      className
    )}
    {...props}
  />
));
TabsList.displayName = 'TabsList';
const TabsTrigger = React.forwardRef(({ className, children, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    data-slot="tabs-trigger"
    className={cn(
      'inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap border-b-2 border-transparent px-1 py-0 font-sans text-ui font-medium text-secondary-foreground outline-hidden transition-colors hover:text-foreground focus-visible:bg-primary/10 focus-visible:shadow-[inset_0_-3px_0_0_currentColor] data-[state=active]:border-primary data-[state=active]:text-primary disabled:pointer-events-none disabled:opacity-50',
      className
    )}
    {...props}
  >
    <span>{children}</span>
  </TabsPrimitive.Trigger>
));
TabsTrigger.displayName = 'TabsTrigger';
const TabsContent = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    data-slot="tabs-content"
    ref={ref}
    forceMount
    className={cn('mt-2 w-full data-[state=inactive]:hidden', className)}
    {...props}
  />
));
TabsContent.displayName = 'TabsContent';
export { Tabs, TabsList, TabsTrigger, TabsContent };
