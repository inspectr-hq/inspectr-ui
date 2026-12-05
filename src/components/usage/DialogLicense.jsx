import React, { useState } from 'react';
import ConfigurationDialog from '../ui/configuration-dialog';
import LicenseKeyForm from './LicenseKeyForm';
import '../../styles/usage.css';

export default function DialogLicense({ open, onClose, onSubmit }) {
  const [busy, setBusy] = useState(false);
  return (
    <ConfigurationDialog
      open={open}
      title="Update license"
      description="Apply a license key to this Inspectr installation."
      size="medium"
      onClose={onClose}
      busy={busy}
      dismissible={!busy}
    >
      {open && (
        <LicenseKeyForm
          upload
          onPending={setBusy}
          onCancel={onClose}
          onSubmit={async (key) => {
            await onSubmit(key);
            onClose();
          }}
        />
      )}
    </ConfigurationDialog>
  );
}
