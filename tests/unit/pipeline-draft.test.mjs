import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blankPipeline,
  parseObject,
  patchStepDraft,
  pipelineRequest,
  sourceFingerprint,
  toPipelineDraft
} from '../../src/components/analytics/pipelineDraft.js';

test('SQL suggestions survive saving and reloading the same execution definition', () => {
  const definition = {
    name: 'Usage',
    parameters: {},
    steps: [
      { id: 'usage', type: 'dataset', dataset_id: 'd', parameters: {} },
      { id: 'query', type: 'sql', query: 'SELECT * FROM usage', inputs: { usage: 'usage' } }
    ],
    outputs: []
  };
  const before = toPipelineDraft(definition);
  const after = toPipelineDraft(pipelineRequest(before));
  assert.notEqual(before.steps[0].uiKey, after.steps[0].uiKey);
  assert.equal(sourceFingerprint(before, 'query'), sourceFingerprint(after, 'query'));
  after.steps[1].query = 'SELECT 1';
  assert.notEqual(sourceFingerprint(before, 'query'), sourceFingerprint(after, 'query'));
});

test('pipeline drafts keep structured values synchronized with JSON edits', () => {
  const draft = toPipelineDraft({
    ...blankPipeline(),
    parameters: { month: { type: 'month' } },
    steps: [{ id: 'query', type: 'sql', query: 'SELECT 1', inputs: { a: 'source' } }]
  });
  assert.deepEqual(draft.parameters, { month: { type: 'month' } });
  assert.deepEqual(draft.steps[0].inputs, { a: 'source' });
  const step = patchStepDraft(draft.steps[0], {
    inputText: '{"b":"source"}',
    parameterText: '{"limit":5}'
  });
  assert.deepEqual(step.inputs, { b: 'source' });
  assert.deepEqual(step.parameters, { limit: 5 });
  assert.deepEqual(pipelineRequest({ ...draft, steps: [step] }).steps[0], {
    id: 'query',
    type: 'sql',
    query: 'SELECT 1',
    dialect: 'sqlite',
    inputs: { b: 'source' },
    parameters: { limit: 5 }
  });
});

test('incomplete JSON remains editable and cannot be submitted', () => {
  const draft = toPipelineDraft(blankPipeline());
  const step = patchStepDraft(draft.steps[0], { parameterText: '{"limit":' });
  assert.equal(step.parameterText, '{"limit":');
  assert.deepEqual(step.parameters, {});
  assert.throws(() => pipelineRequest({ ...draft, steps: [step] }));
  assert.deepEqual(parseObject('[]'), {});
  const repaired = patchStepDraft(step, { parameterText: '{"limit":5}' });
  assert.deepEqual(pipelineRequest({ ...draft, steps: [repaired] }).steps[0].parameters, {
    limit: 5
  });
});
