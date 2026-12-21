import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import SnapshotBindingBadge, {
  snapshotPeriod
} from '../../src/components/dashboards/builder/SnapshotBindingBadge.jsx';

const source = { type: 'snapshot', parameters: { snapshot_id: 's1', output: 'usage' } };
const snapshots = {
  s1: {
    name: 'Monthly close',
    created_at: '2026-12-03T12:00:00Z',
    tables: { usage: { window: { from: '2026-11-01T00:00:00Z', to: '2026-12-01T00:00:00Z' } } }
  }
};

describe('Snapshot binding badge', () => {
  it('uses the captured table period rather than the creation date', () => {
    render(<SnapshotBindingBadge source={source} snapshots={snapshots} explain />);
    expect(screen.getByText('Locked to snapshot: Nov 2026')).toBeVisible();
    expect(screen.getByText(/Dashboard time filters do not change this snapshot/)).toBeVisible();
  });

  it('falls back to the snapshot name when the period is unavailable', () => {
    render(<SnapshotBindingBadge source={source} snapshots={{ s1: { name: 'Monthly close' } }} />);
    expect(screen.getByText('Locked to snapshot: Monthly close')).toBeVisible();
  });

  it('does not mark live datasets as locked', () => {
    const { container } = render(
      <SnapshotBindingBadge source={{ type: 'dataset' }} snapshots={snapshots} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('formats exclusive end dates and ignores invalid windows', () => {
    expect(snapshotPeriod({ from: '2026-11-10T00:00:00Z', to: '2026-11-13T00:00:00Z' })).toBe(
      'Nov 10, 2026 to Nov 12, 2026'
    );
    expect(snapshotPeriod({ from: 'invalid', to: '2026-12-01T00:00:00Z' })).toBe('');
  });
});
