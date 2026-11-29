// src/components/settings/ServiceStatus.jsx
import React, { useEffect, useState, useRef } from 'react';
import { useInspectr } from '../../context/InspectrContext';
import { Tooltip } from '../ToolTip.jsx';
import { Button } from '../ui/button';
import '../../styles/settings.css';

export default function ServiceStatus({ component }) {
  const { client } = useInspectr();
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);

  // Hold a ref to the ping function
  const pingRef = useRef(() => {});

  // Ensure loading animation lasts at least this long (ms)
  const MIN_LOADING_TIME = 500;

  useEffect(() => {
    let cancelled = false;

    // Ping the service (with cancellation guard)
    async function ping() {
      if (!cancelled) {
        setStatus('loading');
        setError(null);
      }
      const start = Date.now();

      try {
        const res = await client.service.ping(component);
        const elapsed = Date.now() - start;

        const applySuccess = () => {
          if (!cancelled) {
            setStatus(res.status);
            setError(res.error || null);
          }
        };

        if (elapsed < MIN_LOADING_TIME) {
          setTimeout(applySuccess, MIN_LOADING_TIME - elapsed);
        } else {
          applySuccess();
        }
      } catch (err) {
        const elapsed = Date.now() - start;

        const applyError = () => {
          if (!cancelled) {
            setStatus('down');
            setError(err.message);
          }
        };

        if (elapsed < MIN_LOADING_TIME) {
          setTimeout(applyError, MIN_LOADING_TIME - elapsed);
        } else {
          applyError();
        }
      }
    }

    // On mount, trigger ping
    pingRef.current = ping;
    ping();

    return () => {
      cancelled = true;
    };
  }, [client.service, component]);

  const healthy = ['up', 'healthy', 'ok'].includes(String(status).toLowerCase());
  const tone = healthy ? 'up' : status === 'down' ? 'down' : 'loading';
  const tooltip = error || `${component}: ${status}`;
  return (
    <Tooltip asChild content={tooltip} sideOffset={4} side="left">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Check ${component} status: ${status}`}
        onClick={() => pingRef.current()}
        disabled={status === 'loading'}
      >
        <span aria-hidden="true" className="settings-health-dot" data-status={tone} />
      </Button>
    </Tooltip>
  );
}
