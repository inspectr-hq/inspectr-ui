import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SqlQueryEditor from '../../src/components/analytics/SqlQueryEditor.jsx';

const mocks = vi.hoisted(() => ({
  selection: { startLineNumber: 1, startColumn: 8, endLineNumber: 1, endColumn: 8 },
  executeEdits: vi.fn(),
  pushUndoStop: vi.fn(),
  focus: vi.fn()
}));

vi.mock('../../src/components/payload/MonacoViewer.jsx', async () => {
  const React = await import('react');
  return {
    default: ({ onMount }) => {
      React.useEffect(() => {
        onMount(
          {
            getModel: () => ({}),
            getSelection: () => mocks.selection,
            executeEdits: mocks.executeEdits,
            pushUndoStop: mocks.pushUndoStop,
            focus: mocks.focus,
            addAction: () => {},
            onDidDispose: () => {}
          },
          {
            KeyMod: { CtrlCmd: 1 },
            KeyCode: { Enter: 2 },
            languages: { registerCompletionItemProvider: () => ({ dispose: () => {} }) }
          }
        );
      }, [onMount]);
      return <div aria-label="SQL editor" />;
    }
  };
});

describe('SQL identifier insertion', () => {
  it('runs the query from the editor header', () => {
    const onRun = vi.fn();
    const { rerender } = render(
      <SqlQueryEditor value="SELECT 1" onChange={() => {}} onRun={onRun} tables={[]} />
    );
    const run = screen.getByRole('button', { name: 'Run query' });
    expect(run).toHaveTextContent('Run');
    fireEvent.click(run);
    expect(onRun).toHaveBeenCalledOnce();
    rerender(
      <SqlQueryEditor value="SELECT 1" onChange={() => {}} onRun={onRun} running tables={[]} />
    );
    expect(screen.getByRole('button', { name: 'Run query' })).toBeDisabled();
  });
  it('inserts table and column names at the selection with undo stops', () => {
    render(
      <SqlQueryEditor
        value="SELECT "
        onChange={() => {}}
        showRunButton={false}
        tables={[
          { name: 'usage', stepId: 'usage', fields: [{ name: 'requests', type: 'number' }] }
        ]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Insert table name usage' }));
    expect(mocks.executeEdits).toHaveBeenLastCalledWith('insert-sql-identifier', [
      { range: mocks.selection, text: 'usage', forceMoveMarkers: true }
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Insert column name requests' }));
    expect(mocks.executeEdits).toHaveBeenLastCalledWith('insert-sql-identifier', [
      { range: mocks.selection, text: 'requests', forceMoveMarkers: true }
    ]);
    expect(mocks.pushUndoStop).toHaveBeenCalledTimes(4);
    expect(mocks.focus).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'Copy column name requests' })).toBeVisible();
  });
});
