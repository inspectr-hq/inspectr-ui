import test from 'node:test';
import assert from 'node:assert/strict';
import { resultToCsv, collectSnapshotResult } from '../../src/components/analytics/analyticsCsv.js';

test('CSV escapes values and protects text from spreadsheet formulas', () => {
  assert.equal(
    resultToCsv({
      fields: [{ name: 'label' }, { name: 'value' }],
      rows: [['a,"b"\nc', null], ['=SUM(A1)', -12], ['日本語', true]]
    }),
    'label,value\r\n"a,""b""\nc",\r\n\'=SUM(A1),-12\r\n日本語,true\r\n'
  );
  assert.equal(resultToCsv({ fields: [{ name: 'empty' }], rows: null }), 'empty\r\n');
});

test('snapshot export collects every page using the applied query', async () => {
  const calls = [];
  const fields = [{ name: 'count' }];
  const analytics = {
    async querySnapshot(id, options) {
      calls.push({ id, ...options });
      return {
        result: { fields, rows: [[options.offset]] },
        truncated: options.offset === 0,
        next_offset: 1
      };
    }
  };
  assert.deepEqual(await collectSnapshotResult(analytics, 's1', 'usage', 'SELECT count'), {
    fields,
    rows: [[0], [1]]
  });
  assert.deepEqual(calls.map((call) => call.offset), [0, 1]);
  assert.ok(calls.every((call) => call.sql === 'SELECT count' && call.table === 'usage'));
});

test('snapshot export rejects invalid pagination instead of downloading partial data', async () => {
  await assert.rejects(
    collectSnapshotResult({
      querySnapshot: async () => ({
        result: { fields: [{ name: 'count' }], rows: [[1]] },
        truncated: true,
        next_offset: 0
      })
    }, 's1', 'usage'),
    /next snapshot page/
  );
});
