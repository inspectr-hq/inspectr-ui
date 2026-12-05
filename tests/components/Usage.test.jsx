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
