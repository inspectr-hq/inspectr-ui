import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UsageApp from '../../src/components/UsageApp.jsx';
import UsageSourceBar from '../../src/components/usage/UsageSourceBar.jsx';
import LicensePlanBadge from '../../src/components/usage/LicensePlanBadge.jsx';
import DialogLicenseInfo from '../../src/components/usage/DialogLicenseInfo.jsx';
import InspectrContext from '../../src/context/InspectrContext.jsx';

const metrics = {
  operations: { total_requests: 0, requests_local: 0, requests_ingress: 0 },
  generic: { totals: { mcp: { requests: 9 }, rules: { definitions: 0 } } }
};
const license = {
  license: { plan: 'open_source' },
  features: { mcp: { effective_limit: 0 }, rules: { unlimited: true } },
  usage: { features: { mcp: { used: 0 } } }
};
const makeClient = () => ({
  service: {
    getMetrics: vi.fn().mockResolvedValue(metrics),
    getLicense: vi.fn().mockResolvedValue(license),
    putLicense: vi.fn().mockResolvedValue({})
  }
});
const wrap = (client) => (
  <InspectrContext.Provider value={{ client }}>
    <UsageApp />
  </InspectrContext.Provider>
);

describe('Usage migration', () => {
  it.each([
    ['open_source', 'Open Source'],
    ['Open Source', 'Open Source'],
    ['oss', 'Open Source'],
    ['pro', 'Pro'],
    ['Professional', 'Pro'],
    ['paid', 'Pro'],
    ['Custom license', 'Custom license'],
    [undefined, 'Plan unavailable']
  ])('identifies license plan %s without inventing a tier', (plan, label) => {
    render(<LicensePlanBadge plan={plan} />);
    expect(screen.getByText(label)).toBeVisible();
    if (label !== 'Pro') expect(screen.queryByText('Pro')).not.toBeInTheDocument();
  });
  it('shows source proportions with accessible counts and preserves zero and unknown states', () => {
    const { rerender } = render(<UsageSourceBar name="Requests" proxy={75} ingress={25} />);
    const bar = screen.getByRole('img', { name: 'Requests by source: Proxy 75, Ingress 25.' });
    expect(bar.querySelector('[data-source="proxy"]')).toHaveStyle({ width: '75%' });
    expect(bar.querySelector('[data-source="ingress"]')).toHaveStyle({ width: '25%' });
    expect(screen.getByText('75%')).toBeVisible();
    expect(screen.getByText('25%')).toBeVisible();

    rerender(<UsageSourceBar name="Requests" proxy={2} ingress={1} />);
    expect(screen.getByText('66.7%')).toBeVisible();
    expect(screen.getByText('33.3%')).toBeVisible();

    rerender(<UsageSourceBar name="Requests" proxy={0} ingress={25} />);
    expect(bar.querySelector('[data-source="ingress"]')).toHaveStyle({ width: '100%' });

    rerender(<UsageSourceBar name="Requests" proxy={0} ingress={0} />);
    expect(screen.getByRole('img', { name: /No operations recorded/ })).toHaveAttribute(
      'data-state',
      'empty'
    );
    expect(bar.querySelector('[data-source="ingress"]')).toHaveStyle({ width: '0%' });

    rerender(<UsageSourceBar name="Requests" proxy={75} ingress={null} />);
    expect(
      screen.getByRole('img', {
        name: 'Requests by source: Proxy 75, Ingress N/A. Source proportions unavailable.'
      })
    ).toHaveAttribute('data-state', 'unavailable');
    expect(bar.querySelector('[data-source="proxy"]')).toHaveStyle({ width: '0%' });
  });
  it('distinguishes measured zero, missing metrics, zero quota and unlimited entitlement', async () => {
    render(wrap(makeClient()));
    const operations = await screen.findByRole('region', { name: 'Operations' });
    expect(within(operations).getAllByText('0')[0]).toBeVisible();
    expect(within(operations).getAllByText('N/A').length).toBeGreaterThan(0);
    const quota = screen.getByRole('region', { name: 'MCP usage' });
    expect(quota).toHaveTextContent('0 of 0 uses');
    expect(within(quota).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByRole('region', { name: 'Rules usage' })).toHaveTextContent('Unlimited');
  });
  it('offers retry after metrics failure and keeps licensing failure separate', async () => {
    const user = userEvent.setup();
    const client = makeClient();
    client.service.getMetrics.mockRejectedValueOnce(new Error('Metrics offline'));
    client.service.getLicense.mockRejectedValue(new Error('License offline'));
    render(wrap(client));
    expect(await screen.findByRole('alert')).toHaveTextContent('Metrics offline');
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await screen.findByRole('region', { name: 'Operations' });
    expect(
      screen.getByText('License details unavailable. Usage counters remain available.')
    ).toBeVisible();
    expect(screen.queryByText('Unlimited')).toBeNull();
  });
  it('does not replace a new client response with a stale request', async () => {
    const old = makeClient();
    let resolve;
    old.service.getMetrics.mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r;
        })
    );
    const view = render(wrap(old));
    const current = makeClient();
    current.service.getMetrics.mockResolvedValue({ operations: { total_requests: 42 } });
    view.rerender(wrap(current));
    await screen.findByText('42');
    await act(async () => resolve({ operations: { total_requests: 99 } }));
    expect(screen.queryByText('99')).toBeNull();
  });
  it('retains failed license drafts, validates input and restores trigger focus on Escape', async () => {
    const user = userEvent.setup();
    const client = makeClient();
    client.service.putLicense.mockRejectedValueOnce(new Error('Unable to apply license'));
    render(wrap(client));
    await screen.findByRole('region', { name: 'Operations' });
    const trigger = screen.getByRole('button', { name: 'Update license', exact: true });
    await user.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Update license' });
    await user.click(within(dialog).getByRole('button', { name: 'Apply license' }));
    expect(client.service.putLicense).not.toHaveBeenCalled();
    const field = within(dialog).getByLabelText('License key');
    expect(field).toHaveFocus();
    await user.type(field, '  demo-key  ');
    await user.click(within(dialog).getByRole('button', { name: 'Apply license' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Unable to apply license');
    expect(field).toHaveValue('  demo-key  ');
    await user.click(within(dialog).getByRole('button', { name: 'Apply license' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(client.service.putLicense).toHaveBeenLastCalledWith('demo-key');
    await user.click(trigger);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
  });
  it('identifies expired licenses without a grace period and preserves entitlement details', () => {
    render(
      <InspectrContext.Provider value={{}}>
        <DialogLicenseInfo
          open
          onClose={() => {}}
          license={{
            license: { plan: 'pro', expires_at: '2020-01-01T00:00:00Z', subject: 'acme' },
            features: { mcp: { unlimited: true, remaining: null, effective_limit: 0 } },
            usage: { features: { mcp: { remaining: null, used: 0 } } }
          }}
        />
      </InspectrContext.Provider>
    );
    expect(screen.getByText('Expired', { exact: true })).toBeVisible();
    expect(screen.getByText('Subject')).toBeVisible();
    expect(screen.getByLabelText('MCP entitlement')).toHaveTextContent('Unlimited');
  });
  it('imports a key file and prevents dismissal or duplicate updates while applying', async () => {
    const user = userEvent.setup();
    const client = makeClient();
    let complete;
    client.service.putLicense.mockImplementation(
      () =>
        new Promise((resolve) => {
          complete = resolve;
        })
    );
    render(wrap(client));
    await screen.findByRole('region', { name: 'Operations' });
    await user.click(screen.getByRole('button', { name: 'Update license', exact: true }));
    const dialog = screen.getByRole('dialog', { name: 'Update license' });
    const file = new File(['  demo-file-key  '], 'license.key', { type: 'text/plain' });
    Object.defineProperty(file, 'text', { value: async () => '  demo-file-key  ' });
    await user.upload(within(dialog).getByLabelText('License file'), file);
    await waitFor(() =>
      expect(within(dialog).getByLabelText('License key')).toHaveValue('demo-file-key')
    );
    await user.click(within(dialog).getByRole('button', { name: 'Apply license' }));
    await user.keyboard('{Escape}');
    expect(dialog).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(client.service.putLicense).toHaveBeenCalledTimes(1);
    await act(async () => complete({}));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
  it('refreshes license entitlements from the overview without closing it', async () => {
    const user = userEvent.setup();
    const client = makeClient();
    client.service.getLicense.mockResolvedValueOnce(license).mockResolvedValue({
      ...license,
      license: { plan: 'pro' },
      features: { mcp: { unlimited: true } }
    });
    render(wrap(client));
    await screen.findByRole('region', { name: 'Operations' });
    await user.click(screen.getByRole('button', { name: 'License details' }));
    const dialog = screen.getByRole('dialog', { name: 'License overview' });
    await user.type(within(dialog).getByLabelText('License key'), 'demo-refresh');
    await user.click(within(dialog).getByRole('button', { name: 'Refresh license' }));
    expect(await within(dialog).findByText('Pro', { exact: true })).toBeVisible();
    expect(within(dialog).getByLabelText('License key')).toHaveValue('');
    expect(client.service.putLicense).toHaveBeenCalledWith('demo-refresh');
  });
});

describe('Analytics usage', () => {
  it('shows server counts and storage and refreshes after a plan change', async () => {
    const client = makeClient();
    const analytics = {
      dashboards: { used: 5, limit: 3 },
      datasets: { used: 4, limit: 10 },
      pipelines: { used: 1, limit: 2 },
      snapshot_storage: { used: 1048576, limit: 536870912 },
      snapshot_limit: 33554432
    };
    client.service.getLicense.mockResolvedValueOnce({ ...license, analytics }).mockResolvedValue({
      ...license,
      license: { plan: 'pro' },
      analytics: {
        ...analytics,
        dashboards: { used: 5, limit: 20 },
        datasets: { used: 4, limit: 50 },
        pipelines: { used: 1, limit: 10 }
      }
    });
    render(wrap(client));
    expect(await screen.findByText('5 of 3 dashboards')).toBeVisible();
    expect(screen.getByText('4 of 10 datasets')).toBeVisible();
    expect(screen.getByText('1 of 2 pipelines')).toBeVisible();
    expect(screen.getByText('1 of 512 MiB')).toBeVisible();
    expect(screen.queryByText('Maximum window')).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Refresh' }));
    expect(await screen.findByText('5 of 20 dashboards')).toBeVisible();
    expect(screen.getByText('4 of 50 datasets')).toBeVisible();
    expect(screen.getByText('1 of 10 pipelines')).toBeVisible();
  });
});

describe('Workspace activity layout', () => {
  it('uses two columns for each four-metric card', async () => {
    render(wrap(makeClient()));
    expect(await screen.findByLabelText('Connection activity')).toHaveAttribute('data-columns', '2');
    expect(screen.getByLabelText('Core feature activity')).toHaveAttribute('data-columns', '2');
  });
});

describe('License overview analytics entitlements', () => {
  const analytics = {
    dashboards: { used: 2, limit: 3 },
    datasets: { used: 8, limit: 10 },
    pipelines: { used: 1, limit: 2 },
    snapshot_storage: { used: 1048576, limit: 536870912 },
    snapshot_limit: 33554432,
    scheduling: false
  };

  it.each([
    { scheduling: false, limits: [3, 10, 2], schedulingText: 'Calendar preview only', retention: 'Manual management' },
    { scheduling: true, limits: [20, 50, 10], schedulingText: 'Included', retention: 'Included' }
  ])('shows effective limits and automation for scheduling=$scheduling', ({
    scheduling, limits, schedulingText, retention
  }) => {
    render(
      <DialogLicenseInfo
        open
        onClose={() => {}}
        license={{
          license: { plan: scheduling ? 'pro' : 'open_source' },
          analytics: {
            ...analytics,
            dashboards: { limit: limits[0] },
            datasets: { limit: limits[1] },
            pipelines: { limit: limits[2] },
            scheduling
          }
        }}
      />
    );
    const section = screen.getByRole('region', { name: 'Analytics entitlements' });
    const row = (label) => within(section).getByText(label).parentElement;
    expect(row('Dashboards')).toHaveTextContent(String(limits[0]));
    expect(row('Datasets')).toHaveTextContent(String(limits[1]));
    expect(row('Pipelines')).toHaveTextContent(String(limits[2]));
    expect(row('Snapshot storage')).toHaveTextContent('512 MiB');
    expect(within(section).queryByText('Maximum snapshot size')).not.toBeInTheDocument();
    expect(row('Manual snapshots')).toHaveTextContent('Included');
    expect(row('Pipeline scheduling')).toHaveTextContent(schedulingText);
    expect(row('Automatic retention')).toHaveTextContent(retention);
  });

  it('omits analytics when the license response does not provide it', () => {
    render(<DialogLicenseInfo open onClose={() => {}} license={{ license: { plan: 'open_source' } }} />);
    expect(screen.queryByRole('region', { name: 'Analytics entitlements' })).not.toBeInTheDocument();
  });
});
