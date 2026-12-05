import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPayloadModel,
  findPayloadMatches,
  visiblePayloadLines
} from '../../src/utils/payloadModel.js';

test('JSON folds ignore braces inside strings and retain original source lines', () => {
  const value =
    '{\n  "brace": "} { \\\"quoted\\\"",\n  "items": [\n    {\n      "name": "Needle"\n    }\n  ]\n}\n';
  const model = createPayloadModel(value, 'json');
  assert.equal(model.error, null);
  assert.equal(model.lines.join('\n'), value);
  assert.deepEqual(
    model.ranges.map((r) => [r.start, r.end]),
    [
      [0, 7],
      [2, 6],
      [3, 5]
    ]
  );
  const visible = visiblePayloadLines(model, new Set([model.ranges[1].id]));
  assert.deepEqual(
    visible.map((line) => line.index),
    [0, 1, 2, 7, 8]
  );
  assert.equal(visible[2].hiddenLines, 4);
  const matches = findPayloadMatches(model, 'needle');
  assert.equal(matches.length, 1);
  assert.equal(matches[0].line, 4);
});
test('malformed JSON stays byte-faithful, reports unavailable folding and still supports literal search', () => {
  const value = '{\n "bad": [1,\n';
  const model = createPayloadModel(value, 'json');
  assert.ok(model.error);
  assert.deepEqual(model.ranges, []);
  assert.equal(model.text, value);
  assert.equal(findPayloadMatches(model, '[').length, 1);
  assert.equal(findPayloadMatches(model, '.*').length, 0);
});
test('search offsets remain correct with Unicode, repeated matches and case sensitivity', () => {
  const model = createPayloadModel('İ 😀 Needle needle\nNeedle', 'text');
  const results = findPayloadMatches(model, 'needle');
  assert.deepEqual(
    results.map((r) => model.text.slice(r.start, r.end)),
    ['Needle', 'needle', 'Needle']
  );
  assert.equal(findPayloadMatches(model, 'Needle', true).length, 2);
  assert.equal(findPayloadMatches(model, '').length, 0);
});
test('JSON scalars and empty containers are valid without invented folds', () => {
  for (const value of ['null', 'false', '0', '"hello"', '{}', '[]']) {
    const model = createPayloadModel(value, 'json');
    assert.equal(model.error, null);
    assert.equal(model.ranges.length, 0);
  }
});

test('formatting never repairs truncated XML captures', async () => {
  const { formatXML } = await import('../../src/utils/formatXml.js');
  const truncated = '<root>\n  <item>unfinished';
  assert.equal(formatXML(truncated), truncated);
});
