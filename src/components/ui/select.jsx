import React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { RiArrowDownSLine, RiCheckLine, RiArrowUpSLine } from '@remixicon/react';
import { cn } from '../../lib/utils';

const Select = SelectPrimitive.Root;
const SelectGroup = SelectPrimitive.Group;
const SelectValue = SelectPrimitive.Value;

const SelectTrigger = React.forwardRef(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn(
      'relative flex w-full min-w-[10rem] items-center truncate rounded-lg border border-input bg-background py-2 pl-3 pr-8 text-left text-sm text-secondary-foreground shadow-inspectr-input outline-hidden transition-colors hover:bg-surface-muted focus:border-primary-subtle focus:ring-2 focus:ring-ring disabled:bg-muted disabled:text-muted-foreground [&>span:first-child]:block [&>span:first-child]:w-[90%] [&>span:first-child]:truncate',
      className
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild>
      <RiArrowDownSLine className="absolute right-3 size-5 text-subtle-foreground" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
));
SelectTrigger.displayName = 'SelectTrigger';

const SelectContent = React.forwardRef(
  ({ className, children, position = 'popper', ...props }, ref) => (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={ref}
        position={position}
        sideOffset={4}
        className={cn(
          'ui-select-content max-h-[228px] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-inspectr-dropdown',
          className
        )}
        {...props}
      >
        <SelectPrimitive.ScrollUpButton className="flex justify-center py-1">
          <RiArrowUpSLine className="size-5" />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport className="divide-y divide-border">
          {children}
        </SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="flex justify-center py-1">
          <RiArrowDownSLine className="size-5" />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
);
SelectContent.displayName = 'SelectContent';

const SelectItem = React.forwardRef(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex cursor-default select-none items-center py-2 pl-3 pr-8 text-sm text-muted-foreground outline-hidden data-[highlighted]:bg-muted data-[state=checked]:text-secondary-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...props}
  >
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    <span className="absolute right-3 flex items-center">
      <SelectPrimitive.ItemIndicator>
        <RiCheckLine className="size-5" />
      </SelectPrimitive.ItemIndicator>
    </span>
  </SelectPrimitive.Item>
));
SelectItem.displayName = 'SelectItem';
export { Select, SelectGroup, SelectValue, SelectTrigger, SelectContent, SelectItem };
