import React, { useState } from 'react';
import DialogAuthConfig from '../src/components/settings/DialogAuthConfig.jsx';
import { Button } from '../src/components/ui/button';
export default { title: 'Components/Settings/DialogAuthConfig', component: DialogAuthConfig };
function Example({ fail = false }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        Configure Authentication
      </Button>
      <DialogAuthConfig
        open={open}
        onClose={() => setOpen(false)}
        initialSecret="storybook-secret"
        initialTtl="0"
        onSubmit={async () => {
          if (fail) throw new Error('Authentication update failed. Your draft is retained.');
        }}
      />
    </>
  );
}
export const ZeroTtl = () => <Example />;
export const SaveFailure = () => <Example fail />;
