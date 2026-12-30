import React from 'react';
import DialogLicenseInfo from '../src/components/usage/DialogLicenseInfo.jsx';
import { usageLicense } from './fixtures/usageFixtures';

export default {
  title: 'Components/Dialogs/DialogLicenseInfo',
  component: DialogLicenseInfo
};

const licensePayload = {
  features: {
    mcp: {
      enabled_default: true,
      default_limit: 300,
      licensed_enabled: true,
      licensed_limit: 22,
      effective_enabled: true,
      effective_limit: 22,
      window: 'monthly',
      remaining: 278,
      unlimited: false,
      period_start: '2025-09-01T00:00:00Z'
    }
  },
  license: {
    expires_at: '2026-12-31T23:59:59Z',
    grace_until: '2027-01-15T23:59:59Z',
    updated_at: '2025-09-04T22:19:41Z',
    starts_at: '2025-01-01T00:00:00Z',
    issuer: 'Inspectr',
    subject: 'acme-inc',
    plan: 'opensource'
  },
  usage: {
    features: {
      mcp: {
        used: 22,
        remaining: 278,
        window: 'monthly',
        period_start: '2025-09-01T00:00:00Z'
      }
    }
  }
};

const licensePayloadUnlimited = {
  ...licensePayload,
  features: {
    mcp: {
      ...licensePayload.features.mcp,
      unlimited: true,
      effective_limit: null,
      licensed_limit: null,
      remaining: null
    }
  },
  usage: {
    features: {
      mcp: {
        used: 500,
        remaining: null,
        window: 'monthly',
        period_start: '2025-09-01T00:00:00Z'
      }
    }
  }
};

const noop = () => {};
const mockRefresh = async () => {
  await new Promise((r) => setTimeout(r, 200));
  return { status: 'ok' };
};

export const Overview = () => (
  <DialogLicenseInfo open={true} onClose={noop} license={licensePayload} onRefresh={mockRefresh} />
);

export const OverviewUnlimited = () => (
  <DialogLicenseInfo
    open={true}
    onClose={noop}
    license={licensePayloadUnlimited}
    onRefresh={mockRefresh}
  />
);

const licensePayloadInGrace = {
  ...licensePayload,
  license: {
    ...licensePayload.license,
    expires_at: '2025-09-07T23:59:59Z',
    grace_until: '2025-09-10T23:59:59Z',
    in_grace: true,
    updated_at: '2025-09-08T10:00:00Z'
  }
};

export const InGrace = () => (
  <DialogLicenseInfo
    open={true}
    onClose={noop}
    license={licensePayloadInGrace}
    onRefresh={mockRefresh}
  />
);

const licensePayloadExpired = {
  ...licensePayload,
  license: {
    ...licensePayload.license,
    expires_at: '2025-01-01T00:00:00Z',
    grace_until: '2025-01-05T00:00:00Z',
    in_grace: false,
    updated_at: '2025-01-06T00:00:00Z'
  }
};

export const ExpiredBeyondGrace = () => (
  <DialogLicenseInfo
    open={true}
    onClose={noop}
    license={licensePayloadExpired}
    onRefresh={mockRefresh}
  />
);

export const WithoutRefresh = () => (
  <DialogLicenseInfo open={true} onClose={noop} license={licensePayload} />
);

export const RefreshUnavailable = () => (
  <DialogLicenseInfo
    open={true}
    onClose={noop}
    license={licensePayload}
    onRefresh={async () => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      throw { reason: 'ingress_unreachable' };
    }}
  />
);

export const AnalyticsOpenSource = () => (
  <DialogLicenseInfo
    open={true}
    onClose={noop}
    license={usageLicense('analytics-free')}
    onRefresh={mockRefresh}
  />
);

export const AnalyticsPro = () => (
  <DialogLicenseInfo
    open={true}
    onClose={noop}
    license={usageLicense('analytics-pro')}
    onRefresh={mockRefresh}
  />
);
