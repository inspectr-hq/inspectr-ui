import React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { RiArrowDownSLine, RiCheckLine, RiArrowUpSLine } from '@remixicon/react';
import { cn } from '../../lib/utils';
import { useThemePortalContainer } from './theme';

const Select = SelectPrimitive.Root;
const SelectGroup = SelectPrimitive.Group;
const SelectValue = SelectPrimitive.Value;

const SelectTrigger = React.forwardRef(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    data-slot="select-trigger"
    className={cn(
      'relative flex h-control w-full min-w-0 items-center truncate rounded-md border border-input bg-background py-0 pl-2.5 pr-8 text-left font-sans text-ui text-foreground outline-hidden transition-colors hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-destructive disabled:bg-muted disabled:opacity-50 [&>span:first-child]:block [&>span:first-child]:truncate',
      className
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild>
      <RiArrowDownSLine className="absolute right-2 size-4 text-muted-foreground" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
));
SelectTrigger.displayName = 'SelectTrigger';

const SelectContent = React.forwardRef(
  ({ className, children, position = 'popper', container, ...props }, ref) => {
    const themeContainer = useThemePortalContainer();
    return (
      <SelectPrimitive.Portal container={container || themeContainer || undefined}>
        <SelectPrimitive.Content
          ref={ref}
          position={position}
          sideOffset={4}
          className={cn(
            'ui-select-content max-h-[min(228px,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-border bg-popover font-sans text-ui text-popover-foreground shadow-ui-overlay',
            className
          )}
          {...props}
        >
          <SelectPrimitive.ScrollUpButton className="flex justify-center py-1">
            <RiArrowUpSLine className="size-5" />
          </SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport className="p-1">{children}</SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton className="flex justify-center py-1">
            <RiArrowDownSLine className="size-5" />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    );
  }
);
SelectContent.displayName = 'SelectContent';

const SelectItem = React.forwardRef(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex min-h-control cursor-default select-none items-center rounded-sm py-1 pl-2 pr-8 font-sans text-ui text-popover-foreground outline-hidden data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[state=checked]:font-medium data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...props}
  >
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    <span className="absolute right-2 flex items-center">
      <SelectPrimitive.ItemIndicator>
        <RiCheckLine className="size-4" />
      </SelectPrimitive.ItemIndicator>
    </span>
  </SelectPrimitive.Item>
));
SelectItem.displayName = 'SelectItem';
export { Select, SelectGroup, SelectValue, SelectTrigger, SelectContent, SelectItem };
