import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blankPipeline,
  parseObject,
  patchStepDraft,
  pipelineRequest,
  toPipelineDraft
} from '../../src/components/analytics/pipelineDraft.js';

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
