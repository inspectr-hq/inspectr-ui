const baseMetrics = {
  meta: { installed_at: '2026-10-12T08:00:00Z' },
  operations: {
    total_requests: 1842,
    total_responses: 1805,
    total_event_frames: 560,
    requests_local: 1240,
    requests_ingress: 602,
    responses_local: 1208,
    responses_ingress: 597,
    event_frames_local: 410,
    event_frames_ingress: 150
  },
  generic: {
    totals: {
      sse: { active: 3, reconnect_attempts: 4, total_connections: 24, total_disconnections: 21 },
      mcp: { requests: 248, responses: 242, tools: 186, resources: 42, prompts: 20 },
      rules: {
        definitions: 7,
        actions_executed: 319,
        actions_triggered: 482,
        apply_processed: 1240,
        apply_updated: 96
      },
      features: { registrations: 54, token_refresh: 18, launches: 32, ingress_registrations: 9 }
    }
  },
  rules: {
    actions_by_type: { 'Webhook.Notify': 212, 'Operation.Tag': 180, 'Operation.Close': 90 }
  },
  mcp: { plan: 'open_source' }
};
const zeroNumbers = (value) =>
  typeof value === 'number'
    ? 0
    : value && typeof value === 'object'
      ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, zeroNumbers(item)]))
      : value;
export function usageLicense(mode = 'limited') {
  const unlimited = mode === 'unlimited';
  const limit = mode === 'zero-limit' ? 0 : 1000;
  const used = mode === 'near-limit' ? 960 : mode === 'zero-limit' ? 0 : 248;
  const pro = unlimited || mode === 'analytics-pro';
  const analytics = {
    dashboards: { used: mode === 'analytics-over-limit' ? 5 : 2, limit: pro ? 20 : 3 },
    datasets: { used: 8, limit: pro ? 50 : 10 },
    pipelines: { used: 2, limit: pro ? 10 : 2 },
    snapshot_storage: { used: mode === 'analytics-storage-full' ? 536870912 : 125829120, limit: 536870912 },
    snapshot_limit: 33554432,
    scheduling: pro
  };
  return {
    analytics,
    license: {
      plan: pro ? 'pro' : 'open_source',
      issuer: 'Inspectr',
      subject: 'acme-development',
      starts_at: '2026-10-01T00:00:00Z',
      expires_at: '2027-12-31T23:59:59Z',
      updated_at: '2026-12-01T08:00:00Z'
    },
    features: {
      mcp: {
        effective_enabled: true,
        effective_limit: limit,
        default_limit: 1000,
        unlimited,
        window: 'monthly'
      },
      rules: { effective_enabled: true, effective_limit: 10, default_limit: 10, unlimited }
    },
    usage: {
      features: {
        mcp: {
          used,
          remaining: unlimited ? null : Math.max(0, limit - used),
          window: 'monthly',
          period_start: '2026-12-01T00:00:00Z',
          period_end: '2027-01-01T00:00:00Z'
        }
      }
    }
  };
}
export function createUsageClient({ mode = 'limited', delay = 60 } = {}) {
  let metricsCalls = 0,
    updated = false;
  return {
    service: {
      getMetrics: async () => {
        await new Promise((resolve) => setTimeout(resolve, delay));
        metricsCalls++;
        if (mode === 'error' || (mode === 'recoverable-error' && metricsCalls === 1))
          throw new Error('Usage service unavailable');
        return structuredClone(
          mode === 'missing' ? {} : mode === 'zero' ? zeroNumbers(baseMetrics) : baseMetrics
        );
      },
      getLicense: async () => {
        if (mode === 'license-unavailable') throw new Error('License service unavailable');
        return usageLicense(updated ? 'unlimited' : mode === 'zero' ? 'zero-limit' : mode);
      },
      putLicense: async () => {
        await new Promise((resolve) => setTimeout(resolve, delay));
        if (mode === 'license-error')
          throw new Error('Activation service unavailable. Please try again.');
        updated = true;
        return { status: 'ok' };
      }
    }
  };
}
