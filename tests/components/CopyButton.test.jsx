import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CopyButton from '../../src/components/CopyButton.jsx';

describe('Copy payload migration contract', () => {
  it('copies the exact payload and acknowledges success', async () => {
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const onCopy = vi.fn();
    render(<CopyButton textToCopy={'{\n  "id": 42\n}'} onCopy={onCopy} />);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(write).toHaveBeenCalledWith('{\n  "id": 42\n}');
    expect(onCopy).toHaveBeenCalledOnce();
    expect(screen.getByText('Copied')).toBeVisible();
  });

  it('does not report success when clipboard access is rejected', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Clipboard denied'));
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onCopy = vi.fn();
    render(<CopyButton textToCopy="payload" onCopy={onCopy} />);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(error).toHaveBeenCalled());
    expect(onCopy).not.toHaveBeenCalled();
    expect(screen.queryByText('Copied')).not.toBeInTheDocument();
  });
});
