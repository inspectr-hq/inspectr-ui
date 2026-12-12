import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InspectrContext from '../../src/context/InspectrContext.jsx';
import DialogVersionUpdate from '../../src/components/DialogVersionUpdate.jsx';
import { createDefaultStorageAdapter } from '../../src/utils/storageAdapter.js';

describe('version update dialog', () => {
  it('restores its trigger on Escape and retains the three-day skip behavior', async () => {
    const user = userEvent.setup();
    const getVersion = vi.fn().mockResolvedValue({
      update_available: true,
      current_version: '1.9.3',
      latest_version: '1.9.4'
    });
    render(
      <InspectrContext.Provider
        value={{
          client: { service: { getVersion } },
          storageAdapter: createDefaultStorageAdapter()
        }}
      >
        <DialogVersionUpdate />
      </InspectrContext.Provider>
    );
    const trigger = await screen.findByRole('button', { name: 'Update available' });
    await user.click(trigger);
    expect(
      screen.getByRole('dialog', { name: 'New Inspectr version available' })
    ).toHaveTextContent('1.9.4');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    await user.click(trigger);
    const skippedAt = Date.now();
    await user.click(screen.getByRole('button', { name: 'Skip', exact: true }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Update available' })).not.toBeInTheDocument()
    );
    const stored = Date.parse(localStorage.getItem('inspectrVersionMuteUntil'));
    const delay = 3 * 24 * 60 * 60 * 1000;
    expect(stored).toBeGreaterThanOrEqual(skippedAt + delay);
    expect(stored).toBeLessThanOrEqual(Date.now() + delay);
  });
});
