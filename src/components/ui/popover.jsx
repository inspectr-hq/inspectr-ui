import React from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { cn } from '../../lib/utils';
import { useThemePortalContainer } from './theme.jsx';
import { PortalTheme } from './portal-theme.jsx';

const Popover = PopoverPrimitive.Root;
const PopoverTrigger = PopoverPrimitive.Trigger;
const PopoverAnchor = PopoverPrimitive.Anchor;
const PopoverClose = PopoverPrimitive.Close;
const PopoverContent = React.forwardRef(function PopoverContent(
  { className, children, align = 'start', sideOffset = 4, container, ...props },
  ref
) {
  const themeContainer = useThemePortalContainer();
  return (
    <PopoverPrimitive.Portal container={container || themeContainer || undefined}>
      <PopoverPrimitive.Content align={align} sideOffset={sideOffset} asChild {...props}>
        <PortalTheme
          ref={ref}
          data-slot="popover-content"
          className={cn(
            'ui-popover-content rounded-md border border-border bg-popover p-3 font-sans text-ui text-popover-foreground shadow-lg outline-hidden',
            className
          )}
        >
          {children}
        </PortalTheme>
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  );
});

export { Popover, PopoverTrigger, PopoverAnchor, PopoverClose, PopoverContent };
