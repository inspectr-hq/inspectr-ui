import React from 'react';
import {
  RiAddLine,
  RiArrowDownLine,
  RiArrowUpLine,
  RiDeleteBinLine,
  RiDraggable,
  RiEqualizerLine,
  RiFileCopyLine,
  RiLayoutGridLine,
  RiMoreFill
} from '@remixicon/react';
import { Button } from '../../ui/button.jsx';
import DashboardTilePicker, { suggestedTiles } from './DashboardTilePicker.jsx';
import SnapshotBindingBadge from './SnapshotBindingBadge.jsx';
import { TileContent } from './InspectrDashboardRenderer.jsx';
import { getSparklineResult, getTileResult } from './useDashboardData.js';
import { Card } from '../../ui/card.jsx';
import { Badge } from '../../ui/badge.jsx';
import { FieldGroup } from '../../ui/field.jsx';
import { Popover, PopoverTrigger, PopoverContent } from '../../ui/popover.jsx';
import { moveItem, newId, tileSpan } from './model.js';
import { tileName } from './dashboardEditorModel.js';
import { TextField, SegmentedOptions } from './DashboardTileControls.jsx';

export default function DashboardEditorCanvas({
  definition,
  catalog,
  tileCount,
  dragId,
  setDragId,
  dropTarget,
  setDropTarget,
  settingsSection,
  setSettingsSection,
  update,
  updateSection,
  insert,
  move,
  selectedId,
  selectTile,
  configureTile,
  duplicateTile,
  removeTile,
  datasets,
  client
}) {
  return (
    <main className="dashboard-canvas" aria-label="Dashboard canvas">
      <div className="dashboard-actions">
        <h2>Canvas</h2>
        <Badge variant="outline">{tileCount} tiles</Badge>
      </div>
      {definition.sections.map((section, index) => (
        <section
          key={section.id}
          className="dashboard-canvas-section"
          onDragOver={(event) => {
            if (dragId) event.preventDefault();
          }}
          onDrop={(event) => {
            event.preventDefault();
            if (dragId) move(dragId, section.id);
            setDragId(null);
          }}
        >
          <div className="dashboard-canvas-heading">
            <div className="dashboard-section-title">
              <h3>{section.title || 'Untitled section'}</h3>
              <Badge variant="secondary">{section.tiles.length}</Badge>
            </div>
            <div className="dashboard-actions">
              <DashboardTilePicker
                disabled={tileCount >= 32}
                catalog={catalog}
                onInsert={(preset) => insert(section, preset)}
              />
              <Popover
                open={settingsSection === section.id}
                onOpenChange={(open) =>
                  setSettingsSection((current) =>
                    open ? section.id : current === section.id ? null : current
                  )
                }
              >
                <PopoverTrigger asChild>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Section actions for ${section.title || 'Untitled section'}`}
                  >
                    <RiMoreFill aria-hidden="true" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  className="dashboard-section-popover"
                  aria-label="Section settings"
                >
                  <FieldGroup>
                    <h4>Section settings</h4>
                    <TextField
                      label="Section title"
                      value={section.title}
                      onChange={(title) => updateSection(section.id, { title })}
                    />
                    <SegmentedOptions
                      label="Columns"
                      value={String(section.columns)}
                      options={[1, 2, 3].map((n) => [String(n), `${n} col`])}
                      onChange={(columns) =>
                        updateSection(section.id, { columns: Number(columns) })
                      }
                      description="Tiles snap to the section grid."
                    />
                    <div className="dashboard-actions">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!index}
                        onClick={() =>
                          update({ sections: moveItem(definition.sections, index, -1) })
                        }
                      >
                        <RiArrowUpLine /> Move section up
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={index === definition.sections.length - 1}
                        onClick={() =>
                          update({ sections: moveItem(definition.sections, index, 1) })
                        }
                      >
                        <RiArrowDownLine /> Move section down
                      </Button>
                      <Button
                        size="sm"
                        variant="destructiveOutline"
                        onClick={() => {
                          update({
                            sections: definition.sections.filter((item) => item.id !== section.id)
                          });
                          setSettingsSection(null);
                        }}
                      >
                        <RiDeleteBinLine /> Remove section
                      </Button>
                    </div>
                  </FieldGroup>
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <div className="dashboard-canvas-grid" style={{ '--columns': section.columns }}>
            {section.tiles.map((tile) => (
              <div
                key={tile.id}
                className="dashboard-tile-wrap"
                data-height={tile.layout?.height || 'regular'}
                style={{ '--tile-span': tileSpan(tile, section.columns) }}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('text/plain', tile.id);
                  setDragId(tile.id);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setDropTarget(null);
                }}
                onDragOver={(event) => {
                  if (dragId) {
                    event.preventDefault();
                    event.stopPropagation();
                    const bounds = event.currentTarget.getBoundingClientRect();
                    setDropTarget({
                      id: tile.id,
                      after: event.clientX > bounds.left + bounds.width / 2
                    });
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  const bounds = event.currentTarget.getBoundingClientRect();
                  if (dragId)
                    move(
                      dragId,
                      section.id,
                      tile.id,
                      event.clientX > bounds.left + bounds.width / 2
                    );
                  setDragId(null);
                  setDropTarget(null);
                }}
                data-drop={
                  dragId && dropTarget?.id === tile.id && dragId !== tile.id
                    ? dropTarget.after
                      ? 'after'
                      : 'before'
                    : undefined
                }
                data-dragging={dragId === tile.id || undefined}
              >
                <Card
                  className={'dashboard-tile-card' + (selectedId === tile.id ? ' is-selected' : '')}
                >
                  <div className="dashboard-tile-header">
                    <button
                      type="button"
                      className="dashboard-tile-select"
                      aria-pressed={selectedId === tile.id}
                      onClick={() => selectTile(tile.id)}
                    >
                      <RiDraggable aria-hidden="true" />
                      <span>{tile.title || tileName(tile.type)}</span>
                    </button>
                    <SnapshotBindingBadge
                      source={definition.datasets[tile.dataset]?.source}
                      snapshots={catalog.savedSnapshots}
                    />
                    <div className="dashboard-tile-toolbar" aria-label="Tile actions">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Duplicate tile"
                        title="Duplicate"
                        disabled={tileCount >= 32}
                        onClick={() => duplicateTile(section, tile)}
                      >
                        <RiFileCopyLine />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Configure tile"
                        title="Configure"
                        onClick={() => configureTile(tile.id)}
                      >
                        <RiEqualizerLine />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Delete tile"
                        title="Delete"
                        onClick={() => removeTile(section, tile)}
                      >
                        <RiDeleteBinLine />
                      </Button>
                    </div>
                  </div>
                  <div className="dashboard-tile-visual" inert>
                    {client || ['text', 'html', 'markdown'].includes(tile.type) ? (
                      <TileContent
                        tile={tile}
                        result={getTileResult(datasets, tile)}
                        sparklineResult={getSparklineResult(datasets, tile)}
                        filters={tile.filters || definition.filters}
                        compact
                      />
                    ) : (
                      <p>Preview unavailable</p>
                    )}
                  </div>
                </Card>
              </div>
            ))}
          </div>
          {!section.tiles.length && (
            <div className="dashboard-canvas-empty">
              <RiLayoutGridLine aria-hidden="true" />
              <strong>Start this section with a useful signal</strong>
              <p>Choose a suggested tile or browse the full library.</p>
              <div className="dashboard-empty-suggestions">
                {suggestedTiles(catalog).map((preset) => (
                  <Button
                    key={preset.title}
                    size="sm"
                    variant="outline"
                    disabled={tileCount >= 32}
                    onClick={() => insert(section, preset)}
                  >
                    <RiAddLine data-icon="inline-start" /> {preset.title}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </section>
      ))}
      <Button
        variant="outline"
        onClick={() =>
          update({
            sections: [
              ...definition.sections,
              { id: newId(), title: 'New section', columns: 2, tiles: [] }
            ]
          })
        }
        disabled={definition.sections.length >= 12}
      >
        <RiAddLine /> Add section
      </Button>
    </main>
  );
}
