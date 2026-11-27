import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SseFramesViewer from '../../src/components/operations/SseFramesViewer.jsx';

const frames = [
  { id: 'b', event: 'done', timestamp: '2026-01-15T12:00:02Z', data: '{"order":"two"}' },
  { id: 'a', event: 'start', timestamp: '2026-01-15T12:00:01Z', data: '{"order":"one"}' }
];

describe('SSE frame inspection migration contract', () => {
  it('expands one frame without expanding another and preserves the raw payload', async () => {
    const user = userEvent.setup();
    render(<SseFramesViewer frames={frames} />);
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
    const ids = () =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[0].textContent);
    expect(ids()).toEqual(['a', 'b']);
    const heading = screen.getByRole('columnheader', { name: /ID/ });
    await user.click(heading);
    await user.click(heading);
    expect(ids()).toEqual(['b', 'a']);
    await user.click(heading);
    expect(ids()).toEqual(['a', 'b']);
  });

  it('keeps malformed data visible without offering a misleading JSON view', () => {
    render(<SseFramesViewer frames={[{ id: 'broken', data: '{invalid' }]} />);
    expect(screen.getByText('{invalid')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'JSON' })).not.toBeInTheDocument();
  });

  it('handles an empty captured stream', () => {
    render(<SseFramesViewer frames={[]} />);
    expect(screen.getByText('No event frames')).toBeVisible();
  });
});
