import { useEffect, useRef, useState } from 'react';
import {
  NODE_WIDTH,
  NODE_HEIGHT,
  SNAPSHOT_WIDTH,
  SNAPSHOT_HEIGHT,
  SNAPSHOT_GAP,
  SNAPSHOT_POSITION,
  inputsFor,
  autoLayout,
  initialLayout,
  positionFor,
  savePipelineLayout
} from './pipelineCanvasLayout.js';

export default function usePipelineCanvas({
  steps,
  outputs,
  selected,
  pipelineId,
  initialPositions,
  onSelect,
  onConnect,
  onSnapshotInputChange,
  onLayoutChange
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

  return {
    gesture,
    published,
    viewport,
    snapshotDragged,
    view,
    connecting,
    setConnecting,
    wire,
    setWire,
    notice,
    setNotice,
    snapshotInputsOpen,
    setSnapshotInputsOpen,
    pendingSnapshotSource,
    setPendingSnapshotSource,
    inputTarget,
    setInputTarget,
    addingInput,
    setAddingInput,
    selectStep,
    positions,
    snapshot,
    persist,
    fit,
    zoomBy,
    start,
    startConnection,
    move,
    end,
    connectSnapshot,
    cancelGesture,
    moveWithKeyboard,
    arrange,
    connect,
    edges
  };
}
