import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SseFramesViewer from '../../src/components/operations/SseFramesViewer.jsx';
import ResponseContent from '../../src/components/operations/ResponseContent.jsx';

const frames = [
  { id: 'b', event: 'done', timestamp: '2026-01-15T12:00:02Z', data: '{"order":"two"}' },
  { id: 'a', event: 'start', timestamp: '2026-01-15T12:00:01Z', data: '{"order":"one"}' }
];

describe('SSE frame inspection migration contract', () => {
  it('expands one frame without expanding another and preserves the raw payload', async () => {
    const user = userEvent.setup();
    render(<SseFramesViewer frames={frames} />);
    await user.click(screen.getByRole('tab', { name: 'List', exact: true }));
    await user.click(
      within(screen.getByText('a').closest('tr')).getByRole('button', { name: 'JSON' })
    );
    expect(screen.getByTestId('payload-editor')).toHaveTextContent('one');
    expect(screen.getByText('{"order":"one"}')).toBeVisible();
    expect(
      within(screen.getByText('b').closest('tr')).getByRole('button', { name: 'JSON' })
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'RAW' }));
    expect(screen.queryByTestId('payload-editor')).not.toBeInTheDocument();
  });

  it('sorts by event id and resets to chronological order after the third click', async () => {
    const user = userEvent.setup();
    render(<SseFramesViewer frames={frames} />);
    await user.click(screen.getByRole('tab', { name: 'List', exact: true }));
    const ids = () =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[0].textContent);
    expect(ids()).toEqual(['a', 'b']);
    const heading = screen.getByRole('button', { name: 'Sort by ID' });
    await user.click(heading);
    await user.click(heading);
    expect(ids()).toEqual(['b', 'a']);
    await user.click(heading);
    expect(ids()).toEqual(['a', 'b']);
  });

  it('keeps malformed data visible without offering a misleading JSON view', async () => {
    const user = userEvent.setup();
    render(<SseFramesViewer frames={[{ id: 'broken', data: '{invalid' }]} />);
    expect(screen.getByTestId('payload-editor')).toHaveTextContent('{invalid');
    expect(screen.getByText('Invalid JSON. Original payload is preserved below.')).toHaveAttribute(
      'role',
      'status'
    );
    await user.click(screen.getByRole('tab', { name: 'List', exact: true }));
    expect(screen.getByText('{invalid')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'JSON' })).not.toBeInTheDocument();
  });

  it('handles an empty captured stream', () => {
    render(<SseFramesViewer frames={[]} />);
    expect(screen.getByText('No event frames')).toBeVisible();
  });

  it('selects a payload in Events and retains selection when changing modes', async () => {
    const user = userEvent.setup();
    render(<SseFramesViewer frames={frames} raw={'event: done\ndata: {"order":"two"}\n\n'} />);
    expect(screen.getByRole('tab', { name: 'Events', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByText('2 captured events')).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Inspect event 2: done/ }));
    expect(screen.getByTestId('payload-editor')).toHaveTextContent('two');
    await user.click(screen.getByRole('tab', { name: 'Source', exact: true }));
    expect(screen.getByTestId('payload-editor').textContent).toBe(
      'event: done\ndata: {"order":"two"}\n\n'
    );
    await user.click(screen.getByRole('tab', { name: 'Events', exact: true }));
    expect(screen.getByRole('button', { name: /Inspect event 2: done/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('keeps repeated and missing event IDs independently expandable after sorting', async () => {
    const user = userEvent.setup();
    render(
      <SseFramesViewer
        frames={[
          { id: 'repeat', event: 'message', data: '{"index":1}', timestamp: 0 },
          { id: 'repeat', event: 'message', data: '{"index":2}', timestamp: 1 },
          { event: 'comment', data: 'keepalive', timestamp: 2 },
          { event: 'message', data: 'false', timestamp: 3 }
        ]}
      />
    );
    await user.click(screen.getByRole('tab', { name: 'List', exact: true }));
    await user.click(screen.getAllByRole('button', { name: 'JSON', exact: true })[1]);
    expect(screen.getByTestId('payload-editor')).toHaveTextContent('"index": 2');
    await user.click(screen.getByRole('button', { name: 'Sort by Time' }));
    expect(screen.getByTestId('payload-editor')).toHaveTextContent('"index": 2');
    expect(screen.getByText('keepalive')).toBeVisible();
    // JSON false is valid, even though it is not truthy.
    expect(screen.getAllByRole('button', { name: 'JSON', exact: true })).toHaveLength(2);
  });

  it('does not lose List mode or expanded frames when the stream grows', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SseFramesViewer frames={frames} />);
    await user.click(screen.getByRole('tab', { name: 'List', exact: true }));
    await user.click(screen.getAllByRole('button', { name: 'JSON' })[0]);
    rerender(
      <SseFramesViewer
        frames={[...frames, { data: '{"order":"three"}', timestamp: 1900000000000 }]}
      />
    );
    expect(screen.getByRole('tab', { name: 'List', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByText('3 captured events')).toBeVisible();
    expect(screen.getByTestId('payload-editor')).toHaveTextContent('one');
  });

  it('reconstructs multiline source when only captured frames are available', async () => {
    const user = userEvent.setup();
    render(
      <SseFramesViewer
        frames={[
          { event: 'comment', data: 'heartbeat' },
          { id: '1', event: 'message', data: 'first\nsecond' }
        ]}
      />
    );
    await user.click(screen.getByRole('tab', { name: 'Source', exact: true }));
    expect(screen.getByTestId('payload-editor').textContent).toBe(
      ': heartbeat\n\nid: 1\nevent: message\ndata: first\ndata: second\n\n'
    );
    expect(screen.getByText('Reconstructed from captured frames')).toBeVisible();
  });

  it('keeps Source and List choices in the integrated response as frames arrive', async () => {
    const user = userEvent.setup();
    const operation = {
      id: 'stream',
      response: {
        headers: [{ name: 'Content-Type', value: 'text/event-stream' }],
        event_frames: frames,
        body: 'data: first\n\n'
      }
    };
    const { rerender } = render(<ResponseContent operation={operation} />);
    await user.click(screen.getByRole('tab', { name: 'List', exact: true }));
    const next = {
      ...operation,
      response: { ...operation.response, event_frames: [...frames, { data: 'three' }] }
    };
    rerender(<ResponseContent operation={next} />);
    expect(screen.getByRole('tab', { name: 'List', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await user.click(screen.getByRole('tab', { name: 'Source', exact: true }));
    rerender(
      <ResponseContent
        operation={{
          ...next,
          response: {
            ...next.response,
            event_frames: [...next.response.event_frames, { data: 'four' }]
          }
        }}
      />
    );
    expect(screen.getByRole('tab', { name: 'Source', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('defaults single-frame responses to Events, retains JSON access and resets for a different operation', async () => {
    const user = userEvent.setup();
    const operation = {
      id: 'single',
      response: {
        headers: [{ name: 'Content-Type', value: 'text/event-stream' }],
        event_frames: [{ ...frames[0], event: 'message' }]
      }
    };
    const { rerender } = render(<ResponseContent operation={operation} />);
    expect(screen.getByRole('tab', { name: 'Events', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await user.click(screen.getByRole('tab', { name: 'JSON', exact: true }));
    expect(screen.getByTestId('payload-editor')).toHaveTextContent('two');
    await user.click(screen.getByRole('tab', { name: 'List', exact: true }));
    rerender(
      <ResponseContent
        operation={{ id: 'other', response: { ...operation.response, event_frames: frames } }}
      />
    );
    expect(screen.getByRole('tab', { name: 'Events', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('copies the selected payload and the exact captured source independently', async () => {
    const user = userEvent.setup();
    const raw = ': heartbeat\r\nid: original\r\ndata: untouched\r\n\r\n';
    render(<SseFramesViewer frames={frames} raw={raw} />);
    await user.click(screen.getByRole('button', { name: /Inspect event 2: done/ }));
    await user.click(screen.getByRole('button', { name: 'Copy event payload', exact: true }));
    expect(await navigator.clipboard.readText()).toBe('{"order":"two"}');
    await user.click(screen.getByRole('tab', { name: 'Source', exact: true }));
    await user.click(screen.getByRole('button', { name: 'Copy SSE source', exact: true }));
    expect(await navigator.clipboard.readText()).toBe(raw);
  });
});
