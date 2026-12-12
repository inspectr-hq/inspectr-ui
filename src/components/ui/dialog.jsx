import React, { createContext, useContext, useRef } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { RiCloseLine } from '@remixicon/react';
import { cn } from '../../lib/utils';
import { PortalTheme } from './portal-theme.jsx';
import '../../styles/configuration-dialog.css';

const ReturnFocusContext = createContext(null);

function Dialog({ open, defaultOpen, onOpenChange, ...props }) {
  const opener = useRef(typeof document === 'undefined' ? null : document.activeElement);
  const wasOpen = useRef(open ?? defaultOpen);
  // Existing consumers open controlled dialogs from buttons outside DialogTrigger.
  // Remember that button before mounting content (and its autofocus controls).
  if (open && !wasOpen.current && typeof document !== 'undefined') {
    opener.current = document.activeElement;
  }
  wasOpen.current = open ?? wasOpen.current;
  return (
    <ReturnFocusContext.Provider value={opener}>
      <DialogPrimitive.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next) => {
          if (next) opener.current = document.activeElement;
          if (open === undefined) wasOpen.current = next;
          onOpenChange?.(next);
        }}
        {...props}
      />
    </ReturnFocusContext.Provider>
  );
}

const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;
const DialogTitle = DialogPrimitive.Title;
const DialogDescription = DialogPrimitive.Description;

const DialogContent = React.forwardRef(function DialogContent(
  {
    className,
    children,
    container,
    overlayClassName,
    positionClassName,
    variant = 'dialog',
    showCloseButton = true,
    onCloseAutoFocus,
    ...props
  },
  ref
) {
  const opener = useContext(ReturnFocusContext);
  const sheet = variant === 'sheet';
  const banner = variant === 'banner';
  return (
    <DialogPrimitive.Portal container={container || undefined}>
      <div
        className={sheet ? 'ui-sheet-layer' : banner ? 'ui-banner-layer' : 'configuration-dialog'}
      >
        <DialogPrimitive.Overlay
          data-slot="dialog-overlay"
          className={cn(
            sheet
              ? 'ui-sheet-backdrop'
              : banner
                ? 'ui-banner-backdrop'
                : 'configuration-dialog-backdrop',
            overlayClassName
          )}
        />
        <div
          className={cn(
            sheet
              ? 'ui-sheet-position'
              : banner
                ? 'ui-banner-position'
                : 'configuration-dialog-position',
            positionClassName
          )}
        >
          <DialogPrimitive.Content
            asChild
            onCloseAutoFocus={(event) => {
              onCloseAutoFocus?.(event);
              if (!event.defaultPrevented && opener?.current?.isConnected) {
                event.preventDefault();
                opener.current.focus();
              }
            }}
            {...props}
          >
            <PortalTheme
              ref={ref}
              data-slot={sheet ? 'sheet-content' : 'dialog-content'}
              className={cn(
                sheet
                  ? 'ui-sheet-content shadow-xl'
                  : banner
                    ? 'ui-banner-content'
                    : 'configuration-dialog-panel',
                className
              )}
            >
              {children}
              {showCloseButton && (
                <DialogClose
                  className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Close"
                >
                  <RiCloseLine aria-hidden="true" />
                </DialogClose>
              )}
            </PortalTheme>
          </DialogPrimitive.Content>
        </div>
      </div>
    </DialogPrimitive.Portal>
  );
});

export { Dialog, DialogTrigger, DialogClose, DialogContent, DialogTitle, DialogDescription };
