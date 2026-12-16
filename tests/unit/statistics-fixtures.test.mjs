import test from 'node:test';
import assert from 'node:assert/strict';
import { createStatisticsClient } from '../../stories/fixtures/statisticsFixtures.js';

const end = new Date();
end.setHours(0, 0, 0, 0);
const range = { from: new Date(end.getTime() - 48 * 3600000).toISOString(), to: end.toISOString() };

test('Statistics fixtures preserve totals across interval grouping and distribution views', async () => {
  const client = createStatisticsClient();
  const baseline = (await client.stats.getOverview({ ...range, interval: 'hour' })).data;
  for (const interval of ['hour', 'day', 'week', 'month']) {
    const options = { ...range, interval };
    const overview = (await client.stats.getOverview(options)).data;
    const rows = (await client.stats.getBuckets(options)).data;
    assert.equal(overview.total_requests, baseline.total_requests);
    assert.equal(
      rows.reduce((sum, row) => sum + row.requests, 0),
      overview.total_requests
    );
    for (const dimension of ['method', 'status']) {
      const distribution = (await client.stats.aggregateBy(dimension, options)).data.rows;
      assert.equal(
        distribution.reduce((sum, row) => sum + row.count, 0),
        overview.total_requests
      );
    }
  }
});
test('MCP fixture summary, categories, token counts and trend buckets agree', async () => {
  const client = createStatisticsClient();
  const { total, by_category } = (await client.stats.getMcpOperations(range)).data;
  assert.equal(
    Object.values(by_category).reduce((sum, row) => sum + row.count, 0),
    total.count
  );
  for (const interval of ['hour', 'day', 'week', 'month']) {
    const rows = (await client.stats.getMcpBuckets({ ...range, interval })).data;
    for (const key of ['count', 'request_tokens', 'response_tokens', 'total_tokens']) {
      assert.equal(
        rows.reduce((sum, row) => sum + row[key], 0),
        total[key]
      );
    }
    for (const group of ['tool', 'prompt', 'resource']) {
      const grouped = (await client.stats.getMcpBuckets({ ...range, interval, group })).data;
      const count = grouped.reduce(
        (sum, row) => sum + Object.values(row.series).reduce((n, item) => n + item.count, 0),
        0
      );
      assert.equal(count, by_category[group].count);
    }
  }
});
test('Statistics fixture tags produce distinct comparisons, while zero and missing metrics stay distinct', async () => {
  const client = createStatisticsClient();
  const production = (await client.stats.getOverview({ ...range, tag: 'env:production' })).data;
  const staging = (await client.stats.getOverview({ ...range, tag: 'env:staging' })).data;
  assert.ok(production.total_requests > staging.total_requests);
  assert.ok(production.average_response_time > staging.average_response_time);
  const zero = (await createStatisticsClient({ mode: 'zero' }).stats.getOverview(range)).data;
  const missing = (
    await createStatisticsClient({ mode: 'missing-metrics' }).stats.getOverview(range)
  ).data;
  assert.equal(zero.average_response_time, 0);
  assert.equal(missing.average_response_time, null);
});
