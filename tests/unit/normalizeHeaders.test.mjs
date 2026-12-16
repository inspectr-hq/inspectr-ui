import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeHeaders } from '../../src/utils/normalizeHeaders.js';

test('header normalization preserves repeated fields and captured zero/null values', () => {
  assert.deepEqual(
    normalizeHeaders([
      { name: 'Set-Cookie', value: 'session=one' },
      null,
      { key: 'Set-Cookie', value: 'theme=dark' },
      { name: 'X-Count', value: 0 },
      { name: 'X-Empty', value: null }
    ]),
    [
      { name: 'Set-Cookie', value: 'session=one' },
      { name: 'Set-Cookie', value: 'theme=dark' },
      { name: 'X-Count', value: 0 },
      { name: 'X-Empty', value: null }
    ]
  );
});

test('header normalization accepts dictionaries and single records without splitting values', () => {
  assert.deepEqual(normalizeHeaders({ Accept: ['application/json', 'text/plain'], 'X-Count': 0 }), [
    { name: 'Accept', value: ['application/json', 'text/plain'] },
    { name: 'X-Count', value: 0 }
  ]);
  assert.deepEqual(normalizeHeaders({ name: 'Accept', value: 'application/json' }), [
    { name: 'Accept', value: 'application/json' }
  ]);
  for (const input of [undefined, null, '', 0, 'not a header record']) {
    assert.deepEqual(normalizeHeaders(input), []);
  }
});
