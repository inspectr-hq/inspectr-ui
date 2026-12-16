import React, { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RequestDetailActions from '../../src/components/operations/RequestDetailActions.jsx';

function Actions({ callbacks, ...props }) {
  const [replayTarget, onReplayTargetChange] = useState('original');
  return (
    <RequestDetailActions
      {...callbacks}
      replayTarget={replayTarget}
      onReplayTargetChange={onReplayTargetChange}
      {...props}
    />
  );
}

describe('RequestDetailActions migration contract', () => {
  it('copies each format directly without invoking sibling actions', async () => {
    const user = userEvent.setup();
    const callbacks = {
      onCopyCurl: vi.fn(),
      onCopyInspectrCurl: vi.fn(),
      onCopyOperation: vi.fn()
    };
    render(<Actions callbacks={callbacks} hasInspectrCurl />);
    expect(callbacks.onCopyCurl).not.toHaveBeenCalled();
    expect(callbacks.onCopyInspectrCurl).not.toHaveBeenCalled();
    expect(callbacks.onCopyOperation).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Copy cURL', exact: true }));
    expect(callbacks.onCopyCurl).toHaveBeenCalledOnce();
    expect(callbacks.onCopyInspectrCurl).not.toHaveBeenCalled();
    expect(callbacks.onCopyOperation).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Copy cURL via Inspectr', exact: true }));
    expect(callbacks.onCopyInspectrCurl).toHaveBeenCalledOnce();
    expect(callbacks.onCopyOperation).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Copy operation JSON', exact: true }));
    expect(callbacks.onCopyOperation).toHaveBeenCalledOnce();
    expect(callbacks.onCopyCurl).toHaveBeenCalledOnce();
    expect(callbacks.onCopyInspectrCurl).toHaveBeenCalledOnce();
  });

  it('switches replay targets without sending a request until Replay is pressed', async () => {
    const user = userEvent.setup();
    const onReplay = vi.fn();
    render(<Actions callbacks={{ onReplay }} hasProxy />);
    await user.click(screen.getByRole('button', { name: 'Select replay target' }));
    await user.click(screen.getByRole('menuitem', { name: 'Replay via Inspectr' }));
    expect(onReplay).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Replay via Inspectr', exact: true }));
    expect(onReplay).toHaveBeenCalledOnce();
  });

  it('disables unavailable proxy replay and supports Escape with focus return', async () => {
    const user = userEvent.setup();
    render(<Actions />);
    const trigger = screen.getByRole('button', { name: 'Select replay target' });
    await user.click(trigger);
    expect(screen.getByRole('menuitem', { name: /Replay via Inspectr/ })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('preserves trace deep links and reopens an already selected trace', async () => {
    const onViewTrace = vi.fn();
    render(<Actions hasTrace traceHref="#traces/demo/op-1" onViewTrace={onViewTrace} />);
    const trace = screen.getByRole('link', { name: 'View trace' });
    expect(trace).toHaveAttribute('href', '#traces/demo/op-1');
    window.location.hash = '#traces/demo/op-1';
    await userEvent.click(trace);
    expect(onViewTrace).toHaveBeenCalledOnce();
  });

  it('respects export and replay feature gates', () => {
    render(<Actions allowExport={false} allowReplay={false} />);
    expect(
      screen.queryByRole('button', { name: 'Copy cURL via Inspectr' })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Export as JSON' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Select replay target' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'View trace' })).not.toBeInTheDocument();
  });
});
