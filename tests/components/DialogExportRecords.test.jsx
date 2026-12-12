import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InspectrContext from '../../src/context/InspectrContext.jsx';
import DialogExportRecords from '../../src/components/operations/DialogExportRecords.jsx';

vi.mock('dexie-react-hooks', () => ({ useLiveQuery: () => 42 }));
vi.mock('../../src/hooks/useFeaturePreview.jsx', () => ({ default: () => [true] }));
const startTime = '2026-01-15T10:00:00.000Z';

function renderDialog(exportRequest = vi.fn(), props = {}) {
  const callbacks = { onClose: vi.fn(), onContinue: vi.fn(), onCancelRecording: vi.fn() };
  render(
    <InspectrContext.Provider
      value={{
        client: { operations: { export: exportRequest } },
        eventDB: {},
        setToast: vi.fn()
      }}
    >
      <DialogExportRecords open startTime={startTime} {...callbacks} {...props} />
    </InspectrContext.Provider>
  );
  return callbacks;
}

describe('Recording export dialog', () => {
  beforeEach(() => localStorage.clear());

  it('exposes an accessible dialog, count and independent recording actions', async () => {
    const user = userEvent.setup();
    const callbacks = renderDialog();
    expect(screen.getByRole('dialog', { name: 'Export recording' })).toBeVisible();
    expect(screen.getByText(/42 operations recorded since/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Continue recording' }));
    expect(callbacks.onContinue).toHaveBeenCalledOnce();
    expect(callbacks.onCancelRecording).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Cancel recording' }));
    expect(callbacks.onCancelRecording).toHaveBeenCalledOnce();
    expect(callbacks.onClose).not.toHaveBeenCalled();
  });

  it('supports Escape dismissal through the existing close callback', async () => {
    const callbacks = renderDialog();
    await userEvent.keyboard('{Escape}');
    expect(callbacks.onClose).toHaveBeenCalledOnce();
    expect(callbacks.onCancelRecording).not.toHaveBeenCalled();
  });

  it('keeps failed drafts and exports the recording start and JSON formatting on retry', async () => {
    const user = userEvent.setup();
    const exportRequest = vi.fn().mockRejectedValue(new Error('Export unavailable'));
    const callbacks = renderDialog(exportRequest);
    await user.click(screen.getByRole('radio', { name: 'Pretty-printed' }));
    await user.click(screen.getByRole('button', { name: 'Export', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Export unavailable');
    expect(exportRequest).toHaveBeenLastCalledWith({
      since: startTime,
      format: 'json',
      indent: true
    });
    expect(callbacks.onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: 'Pretty-printed' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Export', exact: true }));
    await waitFor(() => expect(exportRequest).toHaveBeenCalledTimes(2));
  });

  it('prevents duplicate exports or dismissal while a request is pending', async () => {
    const exportRequest = vi.fn(() => new Promise(() => {}));
    const callbacks = renderDialog(exportRequest);
    await userEvent.click(screen.getByRole('button', { name: 'Export', exact: true }));
    expect(screen.getByRole('button', { name: 'Exporting…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Continue recording' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel recording' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    expect(callbacks.onClose).not.toHaveBeenCalled();
    expect(exportRequest).toHaveBeenCalledOnce();
  });
});
