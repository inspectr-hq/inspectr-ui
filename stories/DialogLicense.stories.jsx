import React, { useState } from 'react';
import DialogLicense from '../src/components/usage/DialogLicense.jsx';
import { Button } from '../src/components/ui/button';

export default {
  title: 'Components/Dialogs/DialogLicense',
  component: DialogLicense
};

const delay = () => new Promise((resolve) => setTimeout(resolve, 2000));

function LicenseDialogStory({ submit }) {
  const [open, setOpen] = useState(true);
  const [applied, setApplied] = useState(false);

  return (
    <div>
      <Button onClick={() => setOpen(true)}>Open update license</Button>
      {applied && <p role="status">License applied successfully.</p>}
      <DialogLicense
        open={open}
        onClose={() => setOpen(false)}
        onSubmit={async (key) => {
          await submit(key);
          setApplied(true);
        }}
      />
    </div>
  );
}

export const SuccessfulUpdate = () => <LicenseDialogStory submit={delay} />;

export const InvalidKey = () => (
  <LicenseDialogStory
    submit={async () => {
      await delay();
      throw { reason: 'invalid_key' };
    }}
  />
);

export const ActivationUnavailable = () => (
  <LicenseDialogStory
    submit={async () => {
      await delay();
      throw { reason: 'ingress_unreachable' };
    }}
  />
);
