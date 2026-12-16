import test from 'node:test';
import assert from 'node:assert/strict';
import * as insights from '../../src/components/insights/insightsUtils.js';

test('custom ranges display local midnight and preserve the local calendar date across DST', () => {
  const originalTimezone = process.env.TZ;
  process.env.TZ = 'Europe/Brussels';
  try {
    assert.deepEqual(insights.localDateTimeFields('2026-11-28T23:00:00.000Z'), {
      date: '2026-11-29',
      time: '00:00'
    });
    assert.deepEqual(insights.localDateTimeFields('2026-07-14T22:00:00.000Z'), {
      date: '2026-07-15',
      time: '00:00'
    });
  } finally {
    if (originalTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimezone;
  }
});
