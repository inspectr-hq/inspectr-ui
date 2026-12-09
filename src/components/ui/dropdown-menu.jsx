import React from 'react';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { cn } from '../../lib/utils';
import { useThemePortalContainer } from './theme.jsx';
import { PortalTheme } from './portal-theme.jsx';

const DropdownMenu = DropdownMenuPrimitive.Root;
const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
const DropdownMenuGroup = DropdownMenuPrimitive.Group;
const DropdownMenuContent = React.forwardRef(function DropdownMenuContent(
  { className, children, sideOffset = 4, container, ...props },
  ref
) {
  const themeContainer = useThemePortalContainer();
  return (
    <DropdownMenuPrimitive.Portal container={container || themeContainer || undefined}>
      <DropdownMenuPrimitive.Content asChild sideOffset={sideOffset} {...props}>
        <PortalTheme
          ref={ref}
          data-slot="dropdown-menu-content"
          className={cn(
            'ui-dropdown-content min-w-32 rounded-md border border-border bg-popover p-1 font-sans text-caption text-popover-foreground shadow-lg outline-hidden',
            className
          )}
        >
          {children}
        </PortalTheme>
      </DropdownMenuPrimitive.Content>
    </DropdownMenuPrimitive.Portal>
  );
});
const DropdownMenuItem = React.forwardRef(function DropdownMenuItem({ className, ...props }, ref) {
  return (
    <DropdownMenuPrimitive.Item
      ref={ref}
      data-slot="dropdown-menu-item"
      className={cn(
        'relative flex cursor-default select-none items-center gap-2 rounded px-2 py-1.5 outline-hidden data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className
      )}
      {...props}
    />
  );
});

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem
};
