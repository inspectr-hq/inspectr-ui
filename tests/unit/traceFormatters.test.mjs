import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatTraceTimestamp,
  formatTraceDuration
} from '../../src/components/tracing/traceFormatters.js';

test('trace timestamps preserve milliseconds and normalize offset dates to UTC', () => {
  assert.equal(formatTraceTimestamp('2026-11-20T13:57:59.650Z'), '2026-11-20 13:57:59.650 UTC');
  assert.equal(formatTraceTimestamp('2026-11-21T00:30:00+02:00'), '2026-11-20 22:30:00.000 UTC');
  assert.equal(
    formatTraceTimestamp('2026-11-20T13:57:59.650Z', { item: true }),
    '2026-11-20 at 13:57:59.650'
  );
  assert.equal(
    formatTraceTimestamp('2026-11-21T00:30:00+02:00', { timeOnly: true }),
    '22:30:00.000'
  );
});

test('trace timestamps handle missing and malformed captures', () => {
  for (const value of [null, undefined, '', 'not-a-date']) {
    assert.equal(formatTraceTimestamp(value), 'N/A');
  }
});

test('trace durations separate the value from its unit without losing zero or scale', () => {
  for (const [value, expected] of [
    [0, '0 ms'],
    [591, '591 ms'],
    [1500, '1.5 s'],
    [60000, '1 m'],
    [3600000, '1 h'],
    [null, 'N/A']
  ]) {
    assert.equal(formatTraceDuration(value), expected);
  }
});
