import React from 'react';
import { Button } from '../ui/button';
import RuleDialog from './RuleDialog.jsx';

export default function RuleBuilderDialog({
  open,
  title,
  description,
  onClose,
  children,
  footer = null,
  showFooter = true,
  onReset,
  onSave,
  saving = false,
  isEditing = false,
  formId
}) {
  return (
    <RuleDialog
      open={open}
      title={title}
      description={description}
      onClose={onClose}
      closeLabel="Close builder dialog"
      size="rule-editor"
      busy={saving}
      footer={
        footer ||
        (showFooter ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onReset}
              disabled={saving || !onReset}
            >
              {isEditing ? 'Cancel edit' : 'Reset'}
            </Button>
            <Button
              type={formId ? 'submit' : 'button'}
              form={formId}
              onClick={!formId ? onSave : undefined}
              size="sm"
              disabled={saving}
            >
              {saving ? 'Saving…' : isEditing ? 'Update rule' : 'Save rule'}
            </Button>
          </>
        ) : null)
      }
    >
      {children}
    </RuleDialog>
  );
}
