import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RiDatabase2Line } from '@remixicon/react';
import { ResourceLibrary } from '../../src/components/analytics/AnalyticsWorkspace.jsx';

describe('Analytics resource library', () => {
  it('keeps loaded items available when another resource fails', () => {
    const onOpen = vi.fn();
    render(
      <ResourceLibrary
        title="Datasets"
        items={[{ id: 'one', name: 'Usage' }]}
        renderIcon={RiDatabase2Line}
        describe={() => ({ description: 'Saved query', tags: [] })}
        onOpen={onOpen}
        searchLabel="Search datasets"
        error="Dataset unavailable"
      />
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Dataset unavailable');
    expect(screen.getByRole('button', { name: 'Usage' })).toBeVisible();
    expect(screen.queryByText('Nothing saved yet')).not.toBeInTheDocument();
  });
});
