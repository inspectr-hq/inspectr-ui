// stories/ResponseContent.stories.jsx
import React from 'react';
import ResponseContent from '../src/components/operations/ResponseContent.jsx';
import { sseFrames } from './fixtures/sseFrames.js';
import { serializeSseFrames } from '../src/utils/sse.js';
import { Button } from '../src/components/ui/button';

export default {
  title: 'Components/Operations/ResponseContent',
  component: ResponseContent
};

export const DefaultResponse = () => (
  <ResponseContent
    operation={{
      response: {
        body: JSON.stringify({ key: 'value' }, null, '\t'),
        headers: [
          { name: 'Content-Type', value: 'application/json' },
          { key: 'X-Test', value: 'Header' }
        ]
      }
    }}
  />
);

export const EmptyResponse = () => (
  <ResponseContent
    operation={{
      response: {
        body: '',
        headers: []
      }
    }}
  />
);

export const HtmlResponse = () => (
  <ResponseContent
    operation={{
      response: {
        body: '<!DOCTYPE html><html><body><h1>Hello</h1></body></html>',
        headers: [{ name: 'Content-Type', value: 'text/html' }]
      }
    }}
  />
);

export const XmlResponse = () => (
  <ResponseContent
    operation={{
      response: {
        body: '<note><to>User</to><from>Server</from><message>Hello</message></note>',
        headers: [{ name: 'Content-Type', value: 'application/xml' }]
      }
    }}
  />
);

export const ImageResponse = () => (
  <ResponseContent
    operation={{
      response: {
        // 1x1 red PNG
        body: 'R0lGODdhAQABAPAAAP8AAAAAACwAAAAAAQABAAACAkQBADs=',
        headers: [{ name: 'Content-Type', value: 'image/png' }]
      }
    }}
  />
);

export const SseStream = () => (
  <ResponseContent
    operation={{
      id: 'sse-checkout',
      response: {
        status: 200,
        headers: [{ name: 'Content-Type', value: 'text/event-stream' }],
        event_frames: sseFrames,
        body: serializeSseFrames(sseFrames)
      }
    }}
  />
);

export const SseLiveStream = () => {
  const [count, setCount] = React.useState(1);
  const frames = sseFrames.slice(0, count);
  return (
    <>
      <Button
        className="mb-3"
        variant="outline"
        disabled={count === sseFrames.length}
        onClick={() => setCount((current) => current + 1)}
      >
        Receive next event
      </Button>
      <ResponseContent
        operation={{
          id: 'sse-live',
          response: {
            status: 200,
            headers: [{ name: 'Content-Type', value: 'text/event-stream' }],
            event_frames: frames,
            body: serializeSseFrames(frames)
          }
        }}
      />
    </>
  );
};
