import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entitlement, count, sumCounts, dateText } from '../../src/components/usage/usageModel.js';
import { createUsageClient } from '../../stories/fixtures/usageFixtures.js';

test('usage quotas preserve explicit zero, unlimited and unavailable states', () => {
  assert.equal(entitlement({ effective_limit: 0 }, {}, 0).percent, 0);
  assert.equal(entitlement({ effective_limit: 0 }, {}, 1).percent, 100);
  assert.equal(entitlement({ effective_limit: 10, default_limit: 100 }, {}, 5).percent, 50);
  assert.equal(entitlement({ unlimited: true, effective_limit: 10 }, {}, 500).limit, null);
  assert.equal(entitlement({ effective_limit: 10 }, {}, null).percent, null);
  assert.equal(entitlement(undefined, undefined, 1).limit, null);
  assert.equal(count(NaN), null);
  assert.equal(count('0'), null);
  assert.equal(count(0), 0);
  assert.equal(sumCounts(0, 0), 0);
  assert.equal(sumCounts(0, null), null);
  assert.equal(dateText('invalid'), null);
});
test('usage review fixtures reconcile traffic sources and model license application', async () => {
  const client = createUsageClient({ delay: 0 });
  const metrics = await client.service.getMetrics();
  for (const [total, local, ingress] of [
    ['total_requests', 'requests_local', 'requests_ingress'],
    ['total_responses', 'responses_local', 'responses_ingress'],
    ['total_event_frames', 'event_frames_local', 'event_frames_ingress']
  ]) {
    assert.equal(
      metrics.operations[total],
      metrics.operations[local] + metrics.operations[ingress]
    );
  }
  assert.equal((await client.service.getLicense()).features.mcp.unlimited, false);
  await client.service.putLicense('demo');
  assert.equal((await client.service.getLicense()).features.mcp.unlimited, true);
});
