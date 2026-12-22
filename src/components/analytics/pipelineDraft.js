import { newId } from '../dashboards/builder/model.js';

export const pretty = (value) => JSON.stringify(value || {}, null, 2);

export const blankPipeline = () => ({
  name: '',
  parameters: {},
  steps: [{ id: 'step_1', type: 'dataset', dataset_id: '', parameters: {} }],
  outputs: [{ step: 'step_1', name: 'result' }]
});

// Invalid text stays in the editor while structured controls see an empty object.
export function parseObject(text) {
  try {
    const value = JSON.parse(text || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

export function requireObject(text) {
  const value = JSON.parse(text || '{}');
  if (!value || Array.isArray(value) || typeof value !== 'object')
    throw new Error('Expected a JSON object');
  return value;
}

export function toPipelineDraft(pipeline) {
  return {
    ...pipeline,
    parameters: pipeline.parameters || {},
    parameterText: pretty(pipeline.parameters),
    steps: pipeline.steps.map((step) => ({
      ...step,
      uiKey: newId(),
      parameters: step.parameters || {},
      inputs: step.inputs || {},
      parameterText: pretty(step.parameters),
      inputText: pretty(step.inputs)
    }))
  };
}

export function patchStepDraft(step, patch) {
  return {
    ...step,
    ...patch,
    ...('parameterText' in patch && { parameters: parseObject(patch.parameterText) }),
    ...('inputText' in patch && { inputs: parseObject(patch.inputText) })
  };
}

export function pipelineRequest(draft) {
  return {
    name: draft.name,
    parameters: requireObject(draft.parameterText),
    steps: draft.steps.map((step) => ({
      id: step.id,
      type: step.type,
      ...(step.type === 'dataset'
        ? { dataset_id: step.dataset_id }
        : {
            query: step.query || '',
            dialect: 'sqlite',
            inputs: requireObject(step.inputText)
          }),
      parameters: requireObject(step.parameterText)
    })),
    outputs: draft.outputs
  };
}

export function sourceFingerprint(draft, stepId) {
  const index = draft.steps.findIndex((step) => step.id === stepId);
  const normalize = (text) => {
    try {
      return requireObject(text);
    } catch {
      return text;
    }
  };
  return JSON.stringify([
    normalize(draft.parameterText),
    draft.steps.slice(0, index + 1).map((step) => ({
      id: step.id,
      type: step.type,
      ...(step.type === 'dataset'
        ? { dataset_id: step.dataset_id }
        : { query: step.query || '', inputs: normalize(step.inputText) }),
      parameters: normalize(step.parameterText)
    }))
  ]);
}
