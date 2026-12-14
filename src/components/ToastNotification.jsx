// src/components/ToastNotification.jsx
import React, { useEffect, useState } from 'react';
import { RiCheckboxCircleLine, RiCloseLine, RiErrorWarningLine } from '@remixicon/react';
import { Alert, AlertAction, AlertDescription, AlertTitle } from './ui/alert.jsx';
import { Button } from './ui/button.jsx';

const ToastNotification = ({ message, subMessage, onClose, type = 'success' }) => {
  const totalTime = 3000; // total duration in ms
  const tickInterval = 50; // interval update every 50ms
  const [remainingTime, setRemainingTime] = useState(totalTime);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!paused) {
        setRemainingTime((prev) => Math.max(0, prev - tickInterval));
      }
    }, tickInterval);

    return () => clearInterval(interval);
  }, [paused]);

  // When we hit zero, trigger onClose (in an effect, never during render)
  useEffect(() => {
    if (remainingTime === 0) {
      onClose();
    }
  }, [remainingTime, onClose]);

  const isError = type === 'error';
  const Icon = isError ? RiErrorWarningLine : RiCheckboxCircleLine;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Alert
        variant={isError ? 'destructive' : 'default'}
        className={`${isError ? '' : 'border-success/50'} ${subMessage ? 'items-start' : 'items-center'}`}
        role={isError ? 'alert' : 'status'}
        aria-live={isError ? 'assertive' : 'polite'}
      >
        <span
          className={`${subMessage ? 'mt-0.5' : ''} inline-flex size-7 shrink-0 items-center justify-center rounded-full ${isError ? 'bg-error text-error-foreground' : 'bg-success text-success-foreground'}`}
        >
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <AlertTitle>{message}</AlertTitle>
          {subMessage ? (
            <AlertDescription className="break-words">{subMessage}</AlertDescription>
          ) : null}
        </div>
        <AlertAction>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Dismiss notification"
            className="-mr-1 text-muted-foreground"
            onClick={onClose}
          >
            <RiCloseLine aria-hidden="true" />
          </Button>
        </AlertAction>
      </Alert>
    </div>
  );
};

export default ToastNotification;
