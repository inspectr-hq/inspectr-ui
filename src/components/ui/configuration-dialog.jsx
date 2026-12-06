import React from 'react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, Description } from '@headlessui/react';
import { RiCloseLine } from '@remixicon/react';
import { Button } from '../ui/button';
import {
  InspectrTheme,
  useInspectrColorScheme,
  useInspectrThemeStyle,
  buildFoundationThemeStyle
} from '../ui/theme';
import { useInspectr } from '../../context/InspectrContext.jsx';
import { cn } from '../../lib/utils';
import '../../styles/configuration-dialog.css';

export default function ConfigurationDialog({
  open,
  title,
  description,
  onClose,
  closeLabel = 'Close',
  size = 'editor',
  busy = false,
  dismissible = true,
  contentClassName,
  children,
  footer
}) {
  const theme = useInspectrColorScheme();
  const { themeConfig } = useInspectr();
  const ownerStyle = useInspectrThemeStyle();
  const portalStyle = ownerStyle ?? buildFoundationThemeStyle(themeConfig);
  const close = () => {
    if (dismissible) onClose?.();
  };
  return (
    <Dialog open={open} onClose={close} className="configuration-dialog">
      <InspectrTheme theme={theme} style={portalStyle}>
        <DialogBackdrop className="configuration-dialog-backdrop" />
        <div className="configuration-dialog-position">
          <DialogPanel
            className="configuration-dialog-panel"
            data-size={size}
            aria-busy={busy || undefined}
          >
            <header className="configuration-dialog-header">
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
                disabled={!dismissible}
                autoFocus
              >
                <RiCloseLine />
              </Button>
            </header>
            <div className={cn('configuration-dialog-content', contentClassName)}>{children}</div>
            {footer && <footer className="configuration-dialog-footer">{footer}</footer>}
          </DialogPanel>
        </div>
      </InspectrTheme>
    </Dialog>
  );
}
