import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import AnalyticsWorkflowGuide from '../../src/components/analytics/AnalyticsWorkflowGuide.jsx';

it('navigates through the monthly usage workflow', async () => {
  const navigate = vi.fn();
  render(<AnalyticsWorkflowGuide onNavigate={navigate} />);
  const user = userEvent.setup();
  for (const [label, section] of [
    ['Open datasets', 'datasets'],
    ['Open pipelines', 'pipelines'],
    ['Open snapshots', 'snapshots'],
    ['Open dashboards', 'dashboards']
  ]) {
    await user.click(screen.getByRole('button', { name: label }));
    expect(navigate).toHaveBeenLastCalledWith(section);
  }
});
