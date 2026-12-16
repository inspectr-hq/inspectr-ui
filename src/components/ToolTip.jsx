// src/components/ToolTip.jsx

import React from 'react';
import * as TooltipPrimitives from '@radix-ui/react-tooltip';
import { cx } from '../utils/cx.js';
import { useThemePortalContainer } from './ui/theme.jsx';

const Tooltip = React.forwardRef(
  (
    {
      children,
      className,
      content,
      delayDuration,
      defaultOpen,
      open,
      onClick,
      onOpenChange,
      showArrow = true,
      side,
      sideOffset = 10,
      asChild,
      ...props
    },
    forwardedRef
  ) => {
    const portalContainer = useThemePortalContainer();
    return (
      <TooltipPrimitives.Provider delayDuration={150}>
        <TooltipPrimitives.Root
          open={open}
          defaultOpen={defaultOpen}
          onOpenChange={onOpenChange}
          delayDuration={delayDuration}
          inspectr-id="inspectr-raw"
        >
          <TooltipPrimitives.Trigger onClick={onClick} asChild={asChild}>
            {children}
          </TooltipPrimitives.Trigger>
          <TooltipPrimitives.Portal container={portalContainer || undefined}>
            <TooltipPrimitives.Content
              ref={forwardedRef}
              side={side}
              sideOffset={sideOffset}
              align="center"
              className={cx(
                'z-50 max-w-60 select-none rounded-md bg-foreground px-2.5 py-1.5 font-sans text-caption leading-5 text-background shadow-ui-overlay',
                className
              )}
              {...props}
            >
              {content}
              {showArrow && (
                <TooltipPrimitives.Arrow
                  className="border-none fill-foreground"
                  width={12}
                  height={7}
                  aria-hidden="true"
                />
              )}
            </TooltipPrimitives.Content>
          </TooltipPrimitives.Portal>
        </TooltipPrimitives.Root>
      </TooltipPrimitives.Provider>
    );
  }
);

Tooltip.displayName = 'Tooltip';

export { Tooltip };
