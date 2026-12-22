import { parseObject } from './pipelineDraft.js';

export const NODE_WIDTH = 208;
export const NODE_HEIGHT = 100;
export const SNAPSHOT_WIDTH = 184;
export const SNAPSHOT_HEIGHT = 88;
export const COLUMN_SPACING = 336;
export const SNAPSHOT_GAP = 128;
export const SNAPSHOT_POSITION = '$snapshot';
const STORAGE_PREFIX = 'inspectr.pipeline.canvas.v1.';

export const PORT_COLORS = {
  dataset: 'border-blue-600 bg-card focus-visible:ring-blue-500 dark:border-blue-400',
  sql: 'border-violet-600 bg-card focus-visible:ring-violet-500 dark:border-violet-400',
  snapshot: 'border-emerald-600 bg-card focus-visible:ring-emerald-500 dark:border-emerald-400'
};

export const ACTIVE_PORT_COLORS = {
  dataset: 'border-blue-600 bg-blue-500 dark:border-blue-400',
  sql: 'border-violet-600 bg-violet-500 dark:border-violet-400'
};

export const CONNECTION_COLORS = {
  dataset: {
    line: 'text-blue-500/70',
    activeLine: 'text-blue-600 dark:text-blue-400',
    label: 'border-blue-500/40 text-blue-600 dark:text-blue-400',
    activeLabel: 'border-blue-500/70 text-blue-700 dark:text-blue-400'
  },
  sql: {
    line: 'text-violet-500/70',
    activeLine: 'text-violet-600 dark:text-violet-400',
    label: 'border-violet-500/40 text-violet-600 dark:text-violet-400',
    activeLabel: 'border-violet-500/70 text-violet-700 dark:text-violet-400'
  }
};

export function inputsFor(step) {
  if (step.inputs && step.type === 'sql') return step.inputs;
  if (step.type !== 'sql') return {};
  return parseObject(step.inputText);
}

function readLayout(id) {
  if (!id) return {};
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_PREFIX + id) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

export function readPipelineLayout(id) {
  return readLayout(id);
}

export function savePipelineLayout(id, layout) {
  if (!id || !layout) return;
  try {
    localStorage.setItem(STORAGE_PREFIX + id, JSON.stringify(layout));
  } catch {
    // The canvas remains usable when browser storage is unavailable.
  }
}

export function autoLayout(steps, columnSpacing = COLUMN_SPACING) {
  const positions = {};
  const depths = new Map();
  const lanes = new Map();
  steps.forEach((step) => {
    const sources = Object.values(inputsFor(step));
    const depth = sources.reduce((max, id) => Math.max(max, (depths.get(id) ?? -1) + 1), 0);
    const lane = lanes.get(depth) || 0;
    positions[step.id] = { x: 48 + depth * columnSpacing, y: 48 + lane * 144 };
    depths.set(step.id, depth);
    lanes.set(depth, lane + 1);
  });
  return positions;
}

export function initialLayout(steps, id) {
  const saved = readLayout(id);
  const previous = autoLayout(steps, 280);
  const isPreviousAutomaticLayout =
    Object.keys(saved).length === steps.length &&
    steps.every(
      ({ id: stepId }) =>
        saved[stepId]?.x === previous[stepId].x && saved[stepId]?.y === previous[stepId].y
    );
  return isPreviousAutomaticLayout ? autoLayout(steps) : { ...autoLayout(steps), ...saved };
}

export function positionFor(layout, fallback, id) {
  const point = layout[id];
  return point && Number.isFinite(point.x) && Number.isFinite(point.y) ? point : fallback[id];
}

export function bezierRoute(from, to) {
  const bend = Math.max(48, Math.abs(to.x - from.x) * 0.5);
  return {
    path: `M${from.x} ${from.y} C${from.x + bend} ${from.y}, ${to.x - bend} ${to.y}, ${to.x} ${to.y}`,
    label: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
  };
}
