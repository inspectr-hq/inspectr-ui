import React from 'react';
import ConfigurationDialog from './ui/configuration-dialog.jsx';
import { Button } from './ui/button';

export default function DialogDeleteConfirm({
  open,
  rule,
  title,
  description,
  confirmLabel,
  isDeleting,
  error,
  onCancel,
  onConfirm
}) {
  return (
    <ConfigurationDialog
      open={open}
      title={title || 'Delete rule?'}
      description={
        description || (
          <>
            <span>This will permanently remove {rule?.name || 'this rule'}.</span> Actions triggered
            by this rule will no longer run.
          </>
        )
      }
      onClose={onCancel}
      dismissible={!isDeleting}
      size="compact"
      busy={isDeleting}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting…' : confirmLabel || 'Delete Rule'}
          </Button>
        </>
      }
    >
      {error && (
        <p role="alert" className="configuration-dialog-error">
          {error}
        </p>
      )}
    </ConfigurationDialog>
  );
}
