import React, { useEffect, useRef, useState } from 'react';
import {
  RiAddLine,
  RiCodeSSlashLine,
  RiDatabase2Line,
  RiFocus3Line,
  RiSubtractLine,
  RiStackLine,
  RiAddCircleLine,
  RiLayoutMasonryLine,
  RiFullscreenLine,
  RiFullscreenExitLine,
  RiPlayLine,
  RiCloseLine,
  RiArrowRightBoxLine
} from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select.jsx';
import './pipeline-canvas.css';

const NODE_WIDTH = 208;
const NODE_HEIGHT = 100;
const SNAPSHOT_WIDTH = 184;
const SNAPSHOT_HEIGHT = 88;
const COLUMN_SPACING = 336;
const SNAPSHOT_GAP = 128;
const SNAPSHOT_POSITION = '$snapshot';
const STORAGE_PREFIX = 'inspectr.pipeline.canvas.v1.';

const PORT_COLORS = {
  dataset: 'border-blue-600 bg-card focus-visible:ring-blue-500 dark:border-blue-400',
  sql: 'border-violet-600 bg-card focus-visible:ring-violet-500 dark:border-violet-400',
  snapshot: 'border-emerald-600 bg-card focus-visible:ring-emerald-500 dark:border-emerald-400'
};

const ACTIVE_PORT_COLORS = {
  dataset: 'border-blue-600 bg-blue-500 dark:border-blue-400',
  sql: 'border-violet-600 bg-violet-500 dark:border-violet-400'
};

const CONNECTION_COLORS = {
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

function PipelineStepSelect({ value, steps, label, placeholder, onChange }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="font-mono text-xs">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {steps.map((step) => (
          <SelectItem key={step.id} value={step.id} className="font-mono text-xs">
            {step.id}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function inputsFor(step) {
  if (step.type !== 'sql') return {};
  try {
    const inputs = JSON.parse(step.inputText || '{}');
    return inputs && typeof inputs === 'object' && !Array.isArray(inputs) ? inputs : {};
  } catch {
    return {};
  }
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

function autoLayout(steps, columnSpacing = COLUMN_SPACING) {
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

function initialLayout(steps, id) {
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

function positionFor(layout, fallback, id) {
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

export default function PipelineStepFlow({
  steps,
  outputs,
  datasets,
  selected,
  pipelineId,
  initialPositions,
  onSelect,
  onPreview,
  onPreviewSnapshot,
  onAddSQL,
  onAddDataset,
  onConnect,
  onSqlInputsChange,
  aliasWarnings,
  onSnapshotInputChange,
  onLayoutChange,
  onEditOutputs,
  expanded,
  onToggleExpand,
  validation
}) {
  const viewport = useRef(null);
  const gesture = useRef(null);
  const snapshotDragged = useRef(false);
  const layoutRef = useRef(null);
  const fitRef = useRef(null);
  const previousIds = useRef(steps.map((step) => step.id));
  const [layout, setLayout] = useState(() => ({
    ...initialLayout(steps, pipelineId),
    ...initialPositions
  }));
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const [connecting, setConnecting] = useState(null);
  const [wire, setWire] = useState(null);
  const [notice, setNotice] = useState('');
  const [snapshotInputsOpen, setSnapshotInputsOpen] = useState(false);
  const [pendingSnapshotSource, setPendingSnapshotSource] = useState(null);
  const [inputTarget, setInputTarget] = useState(null);
  const [addingInput, setAddingInput] = useState(false);
  useEffect(() => {
    setAddingInput(false);
  }, [inputTarget]);
  const selectStep = (index) => {
    setSnapshotInputsOpen(false);
    setPendingSnapshotSource(null);
    setInputTarget(null);
    onSelect(index);
  };
  const fallback = autoLayout(steps);
  const positions = Object.fromEntries(
    steps.map((step) => [step.id, positionFor(layout, fallback, step.id)])
  );
  const published = outputs.filter((output) => positions[output.step]);
  const right = Math.max(48, ...Object.values(positions).map((point) => point.x + NODE_WIDTH));
  const sourcePoints = published.map((output) => positions[output.step]);
  const automaticSnapshot = {
    x: right + SNAPSHOT_GAP,
    y: sourcePoints.length
      ? sourcePoints.reduce((sum, point) => sum + point.y + NODE_HEIGHT / 2, 0) /
          sourcePoints.length -
        SNAPSHOT_HEIGHT / 2
      : 48
  };
  const snapshot = layout[SNAPSHOT_POSITION] || automaticSnapshot;
  layoutRef.current = {
    ...positions,
    ...(layout[SNAPSHOT_POSITION] ? { [SNAPSHOT_POSITION]: layout[SNAPSHOT_POSITION] } : {})
  };

  const persist = (next) => {
    setLayout(next);
    layoutRef.current = next;
    savePipelineLayout(pipelineId, next);
    onLayoutChange?.(next);
  };

  const fit = (points = positions, snapshotPoint = snapshot) => {
    const width = viewport.current?.clientWidth || 700;
    const height = viewport.current?.clientHeight || 430;
    const nodes = Object.values(points);
    const minX = Math.min(snapshotPoint.x, ...nodes.map((point) => point.x));
    const minY = Math.min(snapshotPoint.y, ...nodes.map((point) => point.y));
    const maxX = Math.max(
      snapshotPoint.x + SNAPSHOT_WIDTH,
      ...nodes.map((point) => point.x + NODE_WIDTH)
    );
    const maxY = Math.max(
      snapshotPoint.y + SNAPSHOT_HEIGHT,
      ...nodes.map((point) => point.y + NODE_HEIGHT)
    );
    const zoom = Math.max(
      0.25,
      Math.min(1.05, (width - 72) / (maxX - minX), (height - 72) / (maxY - minY))
    );
    setView({
      zoom,
      x: (width - (maxX - minX) * zoom) / 2 - minX * zoom,
      y: (height - (maxY - minY) * zoom) / 2 - minY * zoom
    });
  };
  fitRef.current = fit;

  useEffect(() => {
    fitRef.current();
  }, [steps.length]);

  useEffect(() => {
    const element = viewport.current;
    if (!element || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => fitRef.current());
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const oldIds = previousIds.current;
    const nextIds = steps.map((step) => step.id);
    let next = { ...layout };
    let changed = false;
    nextIds.forEach((id, index) => {
      const old = oldIds[index];
      if (old && old !== id && !nextIds.includes(old) && !oldIds.includes(id) && next[old]) {
        next[id] = next[old];
        delete next[old];
        changed = true;
      }
    });
    if (changed) persist(next);
    previousIds.current = nextIds;
    if (connecting && !nextIds.includes(connecting)) setConnecting(null);
  }, [steps]);

  const zoomBy = (factor) => {
    const width = viewport.current?.clientWidth || 700;
    const height = viewport.current?.clientHeight || 430;
    setView((current) => {
      const zoom = Math.max(0.25, Math.min(1.8, current.zoom * factor));
      const ratio = zoom / current.zoom;
      return {
        zoom,
        x: width / 2 - (width / 2 - current.x) * ratio,
        y: height / 2 - (height / 2 - current.y) * ratio
      };
    });
  };

  const start = (event, kind, id) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    if (kind === 'node') {
      event.currentTarget.focus({ preventScroll: true });
      selectStep(steps.findIndex((step) => step.id === id));
    }
    gesture.current = {
      kind,
      id,
      startX: event.clientX,
      startY: event.clientY,
      origin: kind === 'node' ? positions[id] : kind === 'snapshot' ? snapshot : view,
      zoom: view.zoom
    };
    if (kind === 'snapshot') {
      snapshotDragged.current = false;
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } else {
      viewport.current?.setPointerCapture?.(event.pointerId);
    }
  };

  const startConnection = (event, id) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const point = positions[id];
    const from = { x: point.x + NODE_WIDTH, y: point.y + NODE_HEIGHT / 2 };
    gesture.current = { kind: 'connect', id, from };
    setConnecting(id);
    setNotice('Drag to a SQL input port, or select it to connect.');
    setWire({ from, to: from });
    viewport.current?.setPointerCapture?.(event.pointerId);
  };

  const move = (event) => {
    const active = gesture.current;
    if (!active) return;
    if (active.kind === 'connect') {
      const bounds = viewport.current.getBoundingClientRect();
      setWire({
        from: active.from,
        to: {
          x: (event.clientX - bounds.left - view.x) / view.zoom,
          y: (event.clientY - bounds.top - view.y) / view.zoom
        }
      });
      return;
    }
    const dx = event.clientX - active.startX;
    const dy = event.clientY - active.startY;
    if (active.kind === 'snapshot' && Math.hypot(dx, dy) > 3) snapshotDragged.current = true;
    if (active.kind === 'pan') {
      setView((current) => ({ ...current, x: active.origin.x + dx, y: active.origin.y + dy }));
    } else {
      const next = {
        ...layoutRef.current,
        [active.kind === 'snapshot' ? SNAPSHOT_POSITION : active.id]: {
          x: active.origin.x + dx / active.zoom,
          y: active.origin.y + dy / active.zoom
        }
      };
      layoutRef.current = next;
      setLayout(next);
    }
  };

  const end = (event) => {
    const active = gesture.current;
    if (active?.kind === 'node' || active?.kind === 'snapshot') persist(layoutRef.current);
    if (active?.kind === 'connect') {
      const target = document
        .elementFromPoint?.(event.clientX, event.clientY)
        ?.closest('[data-input-index]');
      if (target) connect(Number(target.dataset.inputIndex), active.id);
      else if (
        document.elementFromPoint?.(event.clientX, event.clientY)?.closest('[data-snapshot-input]')
      ) {
        connectSnapshot(active.id);
      }
      setWire(null);
    }
    gesture.current = null;
  };

  const connectSnapshot = (sourceId = connecting) => {
    setInputTarget(null);
    if (!sourceId) {
      setSnapshotInputsOpen(true);
      return;
    }
    if (!steps.some((step) => step.id === sourceId)) return;
    setSnapshotInputsOpen(true);
    if (outputs.length === 1) {
      onSnapshotInputChange?.(0, sourceId);
      setPendingSnapshotSource(null);
      setNotice('Snapshot input updated.');
    } else {
      setPendingSnapshotSource(sourceId);
      setNotice('Choose an output to replace or add a new output.');
    }
    setConnecting(null);
  };

  const cancelGesture = () => {
    if (gesture.current?.kind === 'connect') {
      setConnecting(null);
      setWire(null);
      setNotice('Connection cancelled.');
    }
    gesture.current = null;
  };

  const moveWithKeyboard = (event, id) => {
    const directions = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1]
    };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    const distance = event.shiftKey ? 24 : 8;
    const point = id === SNAPSHOT_POSITION ? snapshot : positions[id];
    persist({
      ...layoutRef.current,
      [id]: { x: point.x + direction[0] * distance, y: point.y + direction[1] * distance }
    });
  };

  const arrange = () => {
    persist(fallback);
    const edge = Math.max(48, ...Object.values(fallback).map((point) => point.x + NODE_WIDTH));
    const sources = published.map((output) => fallback[output.step]).filter(Boolean);
    fit(fallback, {
      x: edge + SNAPSHOT_GAP,
      y: sources.length
        ? sources.reduce((sum, point) => sum + point.y + NODE_HEIGHT / 2, 0) / sources.length -
          SNAPSHOT_HEIGHT / 2
        : 48
    });
  };

  const connect = (target, sourceId = connecting) => {
    if (!sourceId) {
      setInputTarget(steps[target].id);
      setSnapshotInputsOpen(false);
      setNotice('Edit the SQL input connections in the panel.');
      return;
    }
    const source = steps.findIndex((step) => step.id === sourceId);
    if (source < 0 || source >= target) {
      setNotice('SQL inputs must come from an earlier step.');
      return;
    }
    if (onConnect?.(source, target) === false) {
      setNotice('Connection could not be added. Check the step inputs.');
      return;
    }
    setConnecting(null);
    setInputTarget(null);
    setNotice('Input connection added.');
  };

  const edges = [];
  steps.forEach((step, target) => {
    Object.entries(inputsFor(step)).forEach(([alias, sourceId]) => {
      const sourceIndex = steps.findIndex((item) => item.id === sourceId);
      if (sourceIndex >= 0 && positions[sourceId] && target > sourceIndex) {
        const source = positions[sourceId];
        const dest = positions[step.id];
        edges.push({
          key: `${step.id}:${alias}`,
          label: alias,
          targetId: step.id,
          sourceType: steps[sourceIndex].type,
          active:
            !snapshotInputsOpen &&
            (inputTarget === step.id || selected === target || steps[selected]?.id === sourceId),
          from: { x: source.x + NODE_WIDTH, y: source.y + NODE_HEIGHT / 2 },
          to: { x: dest.x, y: dest.y + NODE_HEIGHT / 2 }
        });
      }
    });
  });
  [...new Set(published.map((output) => output.step))].forEach((id) => {
    const source = positions[id];
    edges.push({
      key: 'output:' + id,
      label: published
        .filter((output) => output.step === id)
        .map((output) => output.name || id)
        .join(', '),
      snapshot: true,
      sourceType: steps.find((step) => step.id === id)?.type,
      active: snapshotInputsOpen,
      from: { x: source.x + NODE_WIDTH, y: source.y + NODE_HEIGHT / 2 },
      to: { x: snapshot.x, y: snapshot.y + SNAPSHOT_HEIGHT / 2 }
    });
  });

  return (
    <section className="space-y-3" aria-label="Pipeline canvas">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">Workflow canvas</h3>
          <p className="text-xs text-muted-foreground">
            Drag nodes to arrange the flow. Select a connection label to edit its inputs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onAddDataset}>
            <RiAddLine aria-hidden="true" /> Add dataset step
          </Button>
          <Button variant="outline" size="sm" onClick={onAddSQL}>
            <RiAddLine aria-hidden="true" /> Add SQL step
          </Button>
          <Button variant="outline" size="sm" aria-pressed={expanded} onClick={onToggleExpand}>
            {expanded ? (
              <RiFullscreenExitLine aria-hidden="true" />
            ) : (
              <RiFullscreenLine aria-hidden="true" />
            )}
            {expanded ? 'Collapse canvas' : 'Expand canvas'}
          </Button>
        </div>
      </div>
      {validation && (
        <p
          role={validation.failed ? 'alert' : 'status'}
          className={
            'text-sm ' + (validation.failed ? 'text-destructive' : 'text-muted-foreground')
          }
        >
          {validation.message}
        </p>
      )}
      <div className="pipeline-canvas-container">
        <div className="pipeline-canvas-body overflow-hidden rounded-xl border border-border">
          <div
            ref={viewport}
            className={
              'pipeline-canvas-viewport relative min-w-0 touch-none overflow-hidden bg-muted/30 ' +
              (expanded ? 'h-[min(65vh,680px)]' : 'h-[430px]')
            }
            style={{
              backgroundImage: 'radial-gradient(hsl(var(--border)) 1px, transparent 1px)',
              backgroundSize: '20px 20px'
            }}
            onPointerDown={(event) => {
              if (event.target === event.currentTarget) start(event, 'pan');
            }}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={cancelGesture}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setConnecting(null);
                setWire(null);
                gesture.current = null;
                setNotice('');
              }
            }}
          >
            <div
              className="pointer-events-none absolute left-0 top-0 origin-top-left"
              style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}
            >
              <svg
                className="absolute left-0 top-0 overflow-visible"
                width="1"
                height="1"
                aria-hidden="true"
              >
                {wire && (
                  <path
                    d={bezierRoute(wire.from, wire.to).path}
                    fill="none"
                    stroke="currentColor"
                    className={
                      CONNECTION_COLORS[steps.find((step) => step.id === connecting)?.type]
                        ?.activeLine || 'text-primary'
                    }
                    strokeWidth="2"
                    strokeDasharray="5 4"
                  />
                )}
                {edges.map((edge) => (
                  <path
                    key={edge.key}
                    d={bezierRoute(edge.from, edge.to).path}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={edge.active ? 2.5 : 1.8}
                    className={
                      CONNECTION_COLORS[edge.sourceType]?.[edge.active ? 'activeLine' : 'line'] ||
                      'text-muted-foreground'
                    }
                  />
                ))}
              </svg>
              {edges.map((edge) => (
                <button
                  key={edge.key}
                  type="button"
                  aria-label={`Edit connection ${edge.label} to ${edge.snapshot ? 'snapshot' : edge.targetId}`}
                  title="Edit connection"
                  className={
                    'pointer-events-auto absolute max-w-24 -translate-x-1/2 -translate-y-1/2 truncate rounded-full border bg-card px-2 py-0.5 text-[10px] font-medium shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ' +
                    (CONNECTION_COLORS[edge.sourceType]?.[edge.active ? 'activeLabel' : 'label'] ||
                      'border-border text-muted-foreground')
                  }
                  style={{
                    left: bezierRoute(edge.from, edge.to).label.x,
                    top: bezierRoute(edge.from, edge.to).label.y
                  }}
                  onClick={() => {
                    setConnecting(null);
                    setPendingSnapshotSource(null);
                    setInputTarget(edge.snapshot ? null : edge.targetId);
                    setSnapshotInputsOpen(!!edge.snapshot);
                  }}
                >
                  {edge.label}
                </button>
              ))}
              {steps.map((step, index) => {
                const point = positions[step.id];
                const dataset = datasets.find((item) => item.id === step.dataset_id);
                const isSQL = step.type === 'sql';
                const Icon = isSQL ? RiCodeSSlashLine : RiDatabase2Line;
                const active = index === selected && !snapshotInputsOpen;
                const source = connecting === step.id;
                return (
                  <div
                    key={step.id}
                    className={
                      'pointer-events-auto absolute rounded-xl border bg-card ' +
                      (isSQL
                        ? active
                          ? 'border-violet-600 shadow-md ring-2 ring-violet-500/30 dark:border-violet-400'
                          : 'border-violet-500/40 shadow-sm'
                        : active
                          ? 'border-primary shadow-md'
                          : 'border-border shadow-sm')
                    }
                    style={{ left: point.x, top: point.y, width: NODE_WIDTH, height: NODE_HEIGHT }}
                  >
                    <button
                      type="button"
                      aria-label={`Step ${index + 1}: ${step.id || 'Unnamed'}`}
                      aria-pressed={active}
                      className={
                        'flex size-full cursor-grab flex-col items-start justify-center gap-1 rounded-xl px-4 pr-9 text-left active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 ' +
                        (isSQL ? 'focus-visible:ring-violet-500' : 'focus-visible:ring-ring')
                      }
                      onPointerDown={(event) => start(event, 'node', step.id)}
                      onClick={() => selectStep(index)}
                      onKeyDown={(event) => moveWithKeyboard(event, step.id)}
                    >
                      <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <span
                          className={
                            isSQL ? 'text-violet-600 dark:text-violet-400' : 'text-primary'
                          }
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        {isSQL ? 'SQL' : 'Dataset'} · Step {index + 1}
                      </span>
                      <span className="max-w-full truncate text-sm font-semibold">
                        {step.id || 'Unnamed step'}
                      </span>
                      <span className="max-w-full truncate text-xs text-muted-foreground">
                        {isSQL ? 'SQL transformation' : dataset?.name || 'Select a dataset'}
                      </span>
                    </button>
                    {onPreview && (
                      <button
                        type="button"
                        aria-label={`Preview step ${step.id || index + 1}`}
                        title="Run step preview"
                        onClick={() => {
                          setSnapshotInputsOpen(false);
                          setPendingSnapshotSource(null);
                          setInputTarget(null);
                          onPreview(index);
                        }}
                        className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:border-primary/50 hover:bg-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <RiPlayLine className="size-4" aria-hidden="true" />
                      </button>
                    )}
                    {isSQL && (
                      <button
                        type="button"
                        aria-label={`Connect input of ${step.id}`}
                        title="Connect input"
                        data-input-index={index}
                        onClick={() => connect(index)}
                        className={
                          'absolute -left-2 top-1/2 size-4 -translate-y-1/2 rounded-full border-2 focus-visible:ring-2 ' +
                          (connecting
                            ? ACTIVE_PORT_COLORS.sql + ' focus-visible:ring-violet-500'
                            : PORT_COLORS.sql)
                        }
                      />
                    )}
                    <button
                      type="button"
                      aria-label={`Connect output of ${step.id}`}
                      title="Drag to connect output"
                      onPointerDown={(event) => startConnection(event, step.id)}
                      onClick={() => {
                        setConnecting(step.id);
                        setNotice('Choose a SQL or snapshot input port.');
                      }}
                      className={
                        'absolute -right-2 top-1/2 size-4 -translate-y-1/2 rounded-full border-2 focus-visible:ring-2 ' +
                        (source
                          ? ACTIVE_PORT_COLORS[isSQL ? 'sql' : 'dataset']
                          : PORT_COLORS[isSQL ? 'sql' : 'dataset'])
                      }
                    />
                  </div>
                );
              })}
              <div
                className="pointer-events-auto absolute"
                style={{
                  left: snapshot.x,
                  top: snapshot.y,
                  width: SNAPSHOT_WIDTH,
                  height: SNAPSHOT_HEIGHT
                }}
              >
                <button
                  type="button"
                  onPointerDown={(event) => start(event, 'snapshot', SNAPSHOT_POSITION)}
                  onKeyDown={(event) => moveWithKeyboard(event, SNAPSHOT_POSITION)}
                  onClick={() => {
                    if (snapshotDragged.current) {
                      snapshotDragged.current = false;
                      return;
                    }
                    setInputTarget(null);
                    setPendingSnapshotSource(null);
                    setSnapshotInputsOpen(false);
                    onSelect(-1);
                  }}
                  aria-label="Select snapshot"
                  aria-pressed={selected === -1}
                  className={
                    'flex size-full cursor-grab flex-col justify-center gap-1 rounded-xl border bg-card px-4 text-left active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-emerald-500 ' +
                    (selected === -1 || snapshotInputsOpen
                      ? 'border-emerald-600 shadow-md ring-2 ring-emerald-500/30 dark:border-emerald-400'
                      : 'border-emerald-500/40 shadow-sm')
                  }
                >
                  <span className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <RiStackLine className="size-4" aria-hidden="true" /> Snapshot
                  </span>
                  <span className="text-sm font-semibold">
                    {published.length} published {published.length === 1 ? 'output' : 'outputs'}
                  </span>
                </button>
                {onPreviewSnapshot && (
                  <button
                    type="button"
                    aria-label="Preview snapshot outputs"
                    title="Preview snapshot outputs"
                    disabled={!published.length}
                    onClick={() => {
                      setInputTarget(null);
                      setSnapshotInputsOpen(false);
                      setPendingSnapshotSource(null);
                      onPreviewSnapshot();
                    }}
                    className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:border-emerald-500/50 hover:bg-muted hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-default disabled:opacity-40"
                  >
                    <RiPlayLine className="size-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  data-snapshot-input
                  aria-label="Connect snapshot input"
                  title="Connect snapshot input"
                  onClick={() => connectSnapshot()}
                  className={
                    'absolute -left-2 top-1/2 size-4 -translate-y-1/2 rounded-full border-2 focus-visible:ring-2 ' +
                    PORT_COLORS.snapshot
                  }
                />
              </div>
            </div>
            <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-lg border border-border bg-card p-1 shadow-sm">
              <Button
                variant="ghost"
                size="icon-sm"
                title="Zoom out"
                aria-label="Zoom out"
                onClick={() => zoomBy(0.8)}
              >
                <RiSubtractLine />
              </Button>
              <span className="min-w-10 text-center text-xs tabular-nums text-muted-foreground">
                {Math.round(view.zoom * 100)}%
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                title="Zoom in"
                aria-label="Zoom in"
                onClick={() => zoomBy(1.25)}
              >
                <RiAddCircleLine />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                title="Fit canvas"
                aria-label="Fit canvas"
                onClick={() => fit()}
              >
                <RiFocus3Line />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                title="Auto arrange nodes"
                aria-label="Auto arrange nodes"
                onClick={arrange}
              >
                <RiLayoutMasonryLine />
              </Button>
            </div>
          </div>
          {(inputTarget || snapshotInputsOpen) && (
            <aside
              aria-label="Connection inputs"
              className={
                'pipeline-canvas-inputs space-y-3 overflow-y-auto border-border bg-card p-4 ' +
                (expanded ? 'max-h-[min(65vh,680px)]' : 'max-h-[430px]')
              }
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="flex min-w-0 items-center gap-2 break-words font-semibold">
                  <RiArrowRightBoxLine
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {snapshotInputsOpen ? 'Snapshot inputs' : `Inputs for ${inputTarget}`}
                </h4>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0"
                  aria-label="Close connection inputs"
                  title="Close connection inputs"
                  onClick={() => {
                    setInputTarget(null);
                    setSnapshotInputsOpen(false);
                    setPendingSnapshotSource(null);
                  }}
                >
                  <RiCloseLine aria-hidden="true" />
                </Button>
              </div>
              {inputTarget && (
                <p className="text-xs text-muted-foreground">
                  Configure incoming canvas connections and SQL aliases.
                </p>
              )}
              {inputTarget &&
                steps.some((step) => step.id === inputTarget && step.type === 'sql') &&
                (() => {
                  const index = steps.findIndex((step) => step.id === inputTarget);
                  const inputs = inputsFor(steps[index]);
                  const availableSteps = steps
                    .slice(0, index)
                    .filter((step) => !Object.values(inputs).includes(step.id));
                  const updateInput = (alias, source) => {
                    const next = { ...inputs };
                    if (source) next[alias] = source;
                    else delete next[alias];
                    onSqlInputsChange?.(index, next);
                  };
                  return (
                    <div className="space-y-3">
                      {Object.entries(inputs).map(([alias, source]) => (
                        <div
                          key={alias}
                          className={
                            'grid items-start gap-2 ' +
                            (alias !== source
                              ? 'grid-cols-[minmax(0,1fr)_auto_2rem]'
                              : 'grid-cols-[minmax(0,1fr)_2rem]')
                          }
                        >
                          <PipelineStepSelect
                            label={`Input step for ${alias}`}
                            value={source}
                            steps={steps.slice(0, index)}
                            onChange={(stepId) => updateInput(alias, stepId)}
                          />
                          {alias !== source && (
                            <span
                              className="self-center truncate font-mono text-xs"
                              title={`SQL alias: ${alias}`}
                            >
                              AS {alias}
                            </span>
                          )}
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="self-center text-muted-foreground hover:text-destructive"
                            aria-label={`Disconnect ${alias}`}
                            title={`Disconnect ${alias}`}
                            onClick={() => updateInput(alias, null)}
                          >
                            <RiCloseLine aria-hidden="true" />
                          </Button>
                        </div>
                      ))}
                      {aliasWarnings?.[inputTarget] && (
                        <p role="status" className="text-xs text-amber-700 dark:text-amber-300">
                          Review the SQL query for references to the previous alias{' '}
                          {aliasWarnings[inputTarget]}.
                        </p>
                      )}
                      {!!availableSteps.length && Object.keys(inputs).length < 32 && (
                        <div className="space-y-2 border-t border-border pt-3">
                          {addingInput ? (
                            <label className="grid gap-1 text-xs text-muted-foreground">
                              Connect another step
                              <PipelineStepSelect
                                label="Connect another step"
                                value=""
                                placeholder="Select a step"
                                steps={availableSteps}
                                onChange={(stepId) => {
                                  const sourceIndex = steps.findIndex((step) => step.id === stepId);
                                  if (onConnect?.(sourceIndex, index) !== false)
                                    setAddingInput(false);
                                }}
                              />
                            </label>
                          ) : (
                            <Button variant="ghost" size="sm" onClick={() => setAddingInput(true)}>
                              <RiAddCircleLine aria-hidden="true" /> Connect another step
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              {snapshotInputsOpen && (
                <div className="space-y-3">
                  <Button variant="outline" size="sm" onClick={onEditOutputs}>
                    Edit published outputs
                  </Button>
                  {pendingSnapshotSource && (
                    <p className="text-sm text-muted-foreground">
                      Choose where to connect {pendingSnapshotSource}.
                    </p>
                  )}
                  {outputs.map((output, index) => (
                    <div key={index} className="flex flex-wrap items-end gap-2">
                      <label className="grid min-w-40 flex-1 gap-1 text-sm">
                        {output.name || `Output ${index + 1}`}
                        <select
                          className="rounded-md border border-border bg-background px-3 py-2"
                          value={output.step}
                          onChange={(event) => {
                            onSnapshotInputChange?.(index, event.target.value);
                            setPendingSnapshotSource(null);
                          }}
                        >
                          {steps.map((step) => (
                            <option key={step.id} value={step.id}>
                              {step.id}
                            </option>
                          ))}
                        </select>
                      </label>
                      {pendingSnapshotSource && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            onSnapshotInputChange?.(index, pendingSnapshotSource);
                            setPendingSnapshotSource(null);
                          }}
                        >
                          Replace input
                        </Button>
                      )}
                    </div>
                  ))}
                  {pendingSnapshotSource && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        onSnapshotInputChange?.(outputs.length, pendingSnapshotSource);
                        setPendingSnapshotSource(null);
                      }}
                    >
                      Add output
                    </Button>
                  )}
                </div>
              )}
            </aside>
          )}
        </div>
      </div>
      <div
        className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
        role="status"
      >
        <span>{notice || 'Drag the background to pan. Drag between ports to connect steps.'}</span>
        {connecting && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setConnecting(null);
              setNotice('Connection cancelled.');
            }}
          >
            Cancel connection
          </Button>
        )}
      </div>
    </section>
  );
}
