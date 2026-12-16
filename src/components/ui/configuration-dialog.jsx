import React from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './dialog.jsx';
import { RiCloseLine } from '@remixicon/react';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';

export default function ConfigurationDialog({
  open,
  title,
  description,
  headerIcon,
  onClose,
  closeLabel = 'Close',
  size = 'editor',
  busy = false,
  dismissible = true,
  contentClassName,
  children,
  footer
}) {
  const close = () => {
    if (dismissible) onClose?.();
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DialogContent
        showCloseButton={false}
        data-size={size}
        aria-busy={busy || undefined}
        {...(!description ? { 'aria-describedby': undefined } : {})}
      >
        <header className="configuration-dialog-header">
          <div className="flex min-w-0 items-start gap-3">
            {headerIcon && <span className="mt-0.5 shrink-0">{headerIcon}</span>}
            <div className="min-w-0">
              <DialogTitle>{title}</DialogTitle>
              {description && <DialogDescription>{description}</DialogDescription>}
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={closeLabel}
            onClick={close}
            disabled={!dismissible}
            autoFocus
          >
            <RiCloseLine />
          </Button>
        </header>
        <div className={cn('configuration-dialog-content', contentClassName)}>{children}</div>
        {footer && <footer className="configuration-dialog-footer">{footer}</footer>}
      </DialogContent>
    </Dialog>
  );
}
