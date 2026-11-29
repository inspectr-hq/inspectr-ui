import React from 'react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, Description } from '@headlessui/react';
import { RiCloseLine } from '@remixicon/react';
import { Button } from '../ui/button';
import { InspectrTheme, useInspectrColorScheme } from '../ui/theme';
import { useInspectr } from '../../context/InspectrContext.jsx';
import '../../styles/rules.css';

export default function RuleDialog({
  open,
  title,
  description,
  onClose,
  closeLabel = 'Close',
  size = 'editor',
  busy = false,
  children,
  footer
}) {
  const theme = useInspectrColorScheme();
  const { themeConfig } = useInspectr();
  const close = () => {
    onClose?.();
  };
  return (
    <Dialog open={open} onClose={close} className="rule-dialog">
      <InspectrTheme theme={theme} themeConfig={themeConfig}>
        <DialogBackdrop className="rule-dialog-backdrop" />
        <div className="rule-dialog-position">
          <DialogPanel className="rule-dialog-panel" data-size={size} aria-busy={busy || undefined}>
            <header className="rule-dialog-header">
              <div>
                <DialogTitle>{title}</DialogTitle>
                {description && <Description>{description}</Description>}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={closeLabel}
                onClick={close}
                autoFocus
              >
                <RiCloseLine />
              </Button>
            </header>
            <div className="rule-dialog-content">{children}</div>
            {footer && <footer className="rule-dialog-footer">{footer}</footer>}
          </DialogPanel>
        </div>
      </InspectrTheme>
    </Dialog>
  );
}
