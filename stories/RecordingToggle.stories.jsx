import React, { useState } from 'react';
import RecordingToggle from '../src/components/RecordingToggle.jsx';
import { Button } from '../src/components/ui/button.jsx';

export default {
  title: 'Components/Common/RecordingToggle',
  component: RecordingToggle,
  decorators: [
    (Story) => (
      <div className="flex justify-end p-8">
        <Story />
      </div>
    )
  ],
  args: { isRecording: true, recordCount: 42, disabled: false },
  argTypes: {
    isRecording: { control: 'boolean' },
    recordCount: { control: { type: 'number', min: 0 } },
    disabled: { control: 'boolean' },
    onClick: { action: 'recording toggled' }
  }
};

export const RecordingWithCounter = {};

export const WaitingForFirstOperation = {
  args: { recordCount: 0 }
};

export const LargeCounter = {
  args: { recordCount: 1240 }
};

export const Idle = {
  args: { isRecording: false, recordCount: 0 }
};

function LiveCounterExample() {
  const [isRecording, setIsRecording] = useState(true);
  const [recordCount, setRecordCount] = useState(42);
  return (
    <div className="flex flex-col items-end gap-6">
      <RecordingToggle
        isRecording={isRecording}
        recordCount={recordCount}
        onClick={() => {
          if (!isRecording) setRecordCount(0);
          setIsRecording(!isRecording);
        }}
      />
      <div className="flex flex-col items-end gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!isRecording}
          onClick={() => setRecordCount((count) => count + 1)}
        >
          Simulate captured operation
        </Button>
        <p className="text-caption text-muted-foreground">
          Example traffic only. Start a new recording to reset the counter.
        </p>
      </div>
    </div>
  );
}

export const LiveCounter = {
  render: () => <LiveCounterExample />,
  parameters: { controls: { disable: true } }
};
