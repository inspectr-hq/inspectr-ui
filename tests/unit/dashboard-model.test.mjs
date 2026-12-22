import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fieldLabel,
  timeAxisFormatter,
  observedComparisonDelta,
  comparisonDelta,
  formatField,
  moveItem,
  queryKey,
  supportedDocument
} from '../../src/components/dashboards/builder/model.js';
import { readFileSync } from 'node:fs';

const catalog = JSON.parse(
  readFileSync(new URL('../fixtures/dashboard/catalog.json', import.meta.url))
);
const definition = JSON.parse(
  readFileSync(new URL('../fixtures/dashboard/monthly.json', import.meta.url))
);

test('dashboard fixture uses supported tiles and protects future documents', () => {
  assert.equal(supportedDocument(definition, catalog), true);
  assert.equal(supportedDocument({ ...definition, schema_version: 2 }, catalog), false);
  assert.equal(
    supportedDocument({ ...definition, sections: [{ tiles: [{ type: 'future' }] }] }, catalog),
    false
  );
});

test('the Storybook dashboard detail includes every supported tile type', () => {
  const examples = new Set(definition.sections.flatMap((section) => section.tiles.map((tile) => tile.type)));
  for (const type of Object.keys(catalog.tiles)) {
    assert.ok(examples.has(type), `Missing Storybook example for ${type}`);
  }
});

test('formats dashboard fields and time axes and qualifies observed comparisons', () => {
  assert.equal(fieldLabel('avg_ms'), 'Average latency');
  assert.equal(fieldLabel('p95_ms'), 'p95 latency');
  assert.equal(fieldLabel('total_requests'), 'Total requests');
  const format = timeAxisFormatter(['2026-11-01T00:00:00.000Z', '2026-11-05T00:00:00.000Z']);
  assert.equal(format('2026-11-01T00:00:00.000Z'), 'Nov 1');
  assert.equal(format('not a date'), 'not a date');
  assert.deepEqual(observedComparisonDelta(120, 100, { unit: 'ms' }, 'unknown', 'unknown'), {
    label: '+20.0 %',
    available: true
  });
  assert.equal(observedComparisonDelta(120, 100, {}, 'partial', 'unknown'), null);
});

test('formats units and compares only usable periods', () => {
  assert.equal(formatField(0.987, { unit: 'fraction' }), '98.7%');
  assert.equal(formatField(120, { unit: 'ms' }), '120 ms');
  assert.equal(formatField(0.987, { unit: 'fraction' }, false, 2), '98.70%');
  assert.equal(formatField(123.456, {}, false, 0), '123');
  assert.deepEqual(comparisonDelta(0.98, 0.95, { unit: 'fraction' }, 'complete', 'complete'), {
    label: '+3.0 pp',
    available: false
  });
  assert.equal(comparisonDelta(120, 100, { unit: 'ms' }, 'unknown', 'unknown'), null);
  assert.equal(comparisonDelta(5, 0, {}, 'complete', 'complete'), null);
  assert.equal(comparisonDelta(5, 2, {}, 'partial', 'complete'), null);
});

test('cache keys include connection, filters and comparison', () => {
  const source = { type: 'statistics.aggregate', parameters: { limit: 20, dimension: 'path' } };
  const filters = { range: 'last_30_days' };
  assert.equal(
    queryKey(source, filters, false, 'a'),
    queryKey({ ...source, parameters: { dimension: 'path', limit: 20 } }, filters, false, 'a')
  );
  assert.notEqual(
    queryKey(source, filters, false, 'a'),
    queryKey(source, { ...filters, tag: 'api' }, false, 'a')
  );
  assert.notEqual(queryKey(source, filters, false, 'a'), queryKey(source, filters, true, 'b'));
  assert.deepEqual(moveItem(['a', 'b'], 0, 1), ['b', 'a']);
});
