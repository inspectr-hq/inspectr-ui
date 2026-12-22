import React from 'react';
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
import './pipeline-canvas.css';

import {
  NODE_WIDTH,
  NODE_HEIGHT,
  SNAPSHOT_WIDTH,
  SNAPSHOT_HEIGHT,
  SNAPSHOT_POSITION,
  PORT_COLORS,
  ACTIVE_PORT_COLORS,
  CONNECTION_COLORS,
  bezierRoute
} from './pipelineCanvasLayout.js';
import usePipelineCanvas from './usePipelineCanvas.js';
import PipelineCanvasInputs from './PipelineCanvasInputs.jsx';
export { readPipelineLayout, savePipelineLayout, bezierRoute } from './pipelineCanvasLayout.js';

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
  const {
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
  } = usePipelineCanvas({
    steps,
    outputs,
    selected,
    pipelineId,
    initialPositions,
    onSelect,
    onConnect,
    onSnapshotInputChange,
    onLayoutChange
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
          <PipelineCanvasInputs
            inputTarget={inputTarget}
            setInputTarget={setInputTarget}
            snapshotInputsOpen={snapshotInputsOpen}
            setSnapshotInputsOpen={setSnapshotInputsOpen}
            pendingSnapshotSource={pendingSnapshotSource}
            setPendingSnapshotSource={setPendingSnapshotSource}
            addingInput={addingInput}
            setAddingInput={setAddingInput}
            steps={steps}
            outputs={outputs}
            aliasWarnings={aliasWarnings}
            onSqlInputsChange={onSqlInputsChange}
            onConnect={onConnect}
            onSnapshotInputChange={onSnapshotInputChange}
            onEditOutputs={onEditOutputs}
            expanded={expanded}
          />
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
