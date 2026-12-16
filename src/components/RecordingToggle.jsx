import React from 'react';
import NotificationBadge from './NotificationBadge.jsx';
import { Button } from './ui/button.jsx';

export default function RecordingToggle({ isRecording, recordCount, disabled = false, onClick }) {
  const hasCount = isRecording && recordCount > 0;

  return (
    <Button
      type="button"
      variant="outline"
      size="default"
      disabled={disabled}
      aria-pressed={isRecording}
      aria-label={isRecording ? 'Stop recording' : 'Start recording'}
      title={isRecording ? 'Stop recording' : 'Start recording'}
      className="gap-1.5 border-primary px-2.5 text-primary"
      onClick={onClick}
    >
      <span
        aria-hidden="true"
        className={`size-3 rounded-full border border-current ${isRecording ? 'animate-pulse bg-rose-500' : 'bg-transparent'}`}
      />
      {isRecording ? 'Stop recording' : 'Start recording'}
      {hasCount && <NotificationBadge count={recordCount} className="ml-0.5" />}
    </Button>
  );
}
