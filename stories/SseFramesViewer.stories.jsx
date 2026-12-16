import React from 'react';
import SseFramesViewer from '../src/components/operations/SseFramesViewer.jsx';

import { sseFrames as frames } from './fixtures/sseFrames.js';
import { Button } from '../src/components/ui/button';

const longPayload = JSON.stringify({
  checkout_id: 'chk_8f31',
  customer: { id: 'cus_2048', region: 'eu-west', tier: 'business' },
  items: Array.from({ length: 8 }, (_, index) => ({
    sku: `item-${String(index + 1).padStart(2, '0')}`,
    quantity: index + 1,
    unit_price: 1299 + index * 100
  })),
  metadata: { source: 'checkout-api', retryable: false, request_id: 'req_4a9f' }
});

const FrameStage = ({ children }) => (
  <div
    className={[
      'h-[560px] rounded-lg border border-slate-200 bg-background',
      'dark:border-slate-800 dark:bg-gray-950'
    ].join(' ')}
  >
    {children}
  </div>
);

export default {
  title: 'Components/Operations/SseFramesViewer',
  component: SseFramesViewer,
  parameters: { layout: 'padded' }
};

export const RepresentativeStream = () => (
  <FrameStage>
    <SseFramesViewer frames={frames} />
  </FrameStage>
);

export const EmptyFrames = () => (
  <FrameStage>
    <SseFramesViewer frames={[]} />
  </FrameStage>
);

export const MalformedPayload = () => (
  <FrameStage>
    <SseFramesViewer
      frames={[
        {
          id: 'evt_malformed_01',
          event: 'operation.warning',
          timestamp: '2026-01-15T11:58:05.744Z',
          data: '{"operation_id":"op_7f2a", "warning":'
        }
      ]}
    />
  </FrameStage>
);

export const LongJsonPayload = () => (
  <FrameStage>
    <SseFramesViewer
      frames={[
        {
          id: 'evt_large_payload_01',
          event: 'checkout.snapshot',
          timestamp: '2026-01-15T11:58:05.744Z',
          data: longPayload
        }
      ]}
    />
  </FrameStage>
);

export const HighVolumeStream = () => (
  <FrameStage>
    <SseFramesViewer
      frames={Array.from({ length: 80 }, (_, index) => ({
        id: `evt_01JH_STREAM_${String(index + 1).padStart(3, '0')}`,
        event: index % 2 === 0 ? 'operation.progress' : 'operation.heartbeat',
        timestamp: new Date(Date.UTC(2026, 0, 15, 12, 0, index)).toISOString(),
        data: JSON.stringify({ operation_id: 'op_8b21', sequence: index + 1, progress: index + 1 })
      }))}
    />
  </FrameStage>
);

export const ListMode = () => {
  const [mode, setMode] = React.useState('list');
  return (
    <FrameStage>
      <SseFramesViewer frames={frames} mode={mode} onModeChange={setMode} />
    </FrameStage>
  );
};

export const MixedFrames = () => (
  <FrameStage>
    <SseFramesViewer
      frames={[
        { event: 'comment', timestamp: '2026-01-15T11:58:00.000Z', data: 'keepalive' },
        {
          id: 'repeat',
          event: 'message',
          timestamp: '2026-01-15T11:58:00.100Z',
          data: '{"step":1}'
        },
        {
          id: 'repeat',
          event: 'message',
          timestamp: '2026-01-15T11:58:00.200Z',
          data: '{"step":2}'
        },
        {
          event: 'operation.warning',
          timestamp: '2026-01-15T11:58:00.300Z',
          data: '{"incomplete":'
        },
        {
          event: 'message',
          timestamp: '2026-01-15T11:58:00.400Z',
          data: 'first line\nsecond line'
        },
        { event: 'message', timestamp: '2026-01-15T11:58:00.500Z', data: 'false' }
      ]}
    />
  </FrameStage>
);

export const LiveStream = () => {
  const [count, setCount] = React.useState(1);
  return (
    <>
      <div className="mb-3 flex gap-2">
        <Button
          variant="outline"
          disabled={count === frames.length}
          onClick={() => setCount((current) => current + 1)}
        >
          Receive next event
        </Button>
        <Button variant="ghost" onClick={() => setCount(1)}>
          Reset stream
        </Button>
      </div>
      <FrameStage>
        <SseFramesViewer frames={frames.slice(0, count)} />
      </FrameStage>
    </>
  );
};
