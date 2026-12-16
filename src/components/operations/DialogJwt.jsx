// src/components/operations/DialogJwt.jsx
import React from 'react';
import CopyButton from '../CopyButton.jsx';
import ConfigurationDialog from '../ui/configuration-dialog.jsx';
import { Button } from '../ui/button.jsx';

const JwtIcon = () => (
  <span className="grid size-9 place-items-center rounded-full bg-primary/10">
    <svg aria-hidden="true" className="size-6" viewBox="0 0 48 48">
      <polygon
        fill="#546e7a"
        points="21.906,31.772 24.507,29.048 27.107,31.772 27.107,43 21.906,43"
      />
      <polygon
        fill="#f50057"
        points="17.737,29.058 21.442,28.383 21.945,32.115 15.345,41.199 11.138,38.141"
      />
      <polygon
        fill="#d500f9"
        points="15.962,24.409 19.355,26.041 17.569,29.356 6.89,32.825 5.283,27.879"
      />
      <polygon
        fill="#29b6f6"
        points="17.256,19.607 19.042,22.922 15.649,24.554 4.97,21.084 6.577,16.137"
      />
      <polygon
        fill="#00e5ff"
        points="21.126,16.482 20.623,20.214 16.918,19.539 10.318,10.455 14.526,7.398"
      />
      <polygon
        fill="#546e7a"
        points="26.094,16.228 23.493,18.952 20.893,16.228 20.893,5 26.094,5"
      />
      <polygon
        fill="#f50057"
        points="30.262,18.943 26.558,19.618 26.055,15.886 32.654,6.802 36.862,9.859"
      />
      <polygon
        fill="#d500f9"
        points="32.039,23.59 28.645,21.958 30.431,18.643 41.11,15.174 42.717,20.12"
      />
      <polygon
        fill="#29b6f6"
        points="30.744,28.393 28.958,25.078 32.351,23.447 43.03,26.916 41.423,31.863"
      />
      <polygon
        fill="#00e5ff"
        points="26.874,31.518 27.378,27.786 31.082,28.461 37.682,37.545 33.474,40.602"
      />
    </svg>
  </span>
);

const DialogJwt = ({ open, onClose, decoded }) => {
  const jwtText = JSON.stringify(decoded, null, 2);

  const formatTimestamp = (ts) => {
    return ts ? new Date(ts * 1000).toLocaleString() : 'N/A';
  };

  return (
    <ConfigurationDialog
      open={open}
      title="Decoded JWT"
      description="Below is the decoded JWT information."
      headerIcon={<JwtIcon />}
      onClose={onClose}
      closeLabel="Close decoded JWT dialog"
      size="compact"
      contentClassName="flex flex-col gap-3"
      footer={
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="relative">
        <div className="absolute right-2 top-2 z-10 rounded bg-background/90 px-1">
          <CopyButton textToCopy={jwtText} />
        </div>
        <pre className="max-h-[min(60vh,32rem)] overflow-auto rounded-md border border-border bg-muted p-3 pr-16 font-mono text-xs leading-5 text-foreground">
          {jwtText}
        </pre>
      </div>
      {decoded && (
        <div className="grid gap-1 border-t border-border pt-3 text-caption text-muted-foreground">
          {decoded?.payload?.iat && <p>Issued At (iat): {formatTimestamp(decoded.payload.iat)}</p>}
          {decoded?.payload?.nbf && <p>Not Before (nbf): {formatTimestamp(decoded.payload.nbf)}</p>}
          {decoded?.payload?.exp && <p>Expires At (exp): {formatTimestamp(decoded.payload.exp)}</p>}
        </div>
      )}
    </ConfigurationDialog>
  );
};

export default DialogJwt;
