import React from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InspectrContext from '../../src/context/InspectrContext.jsx';
import RuleImportDialog from '../../src/components/rules/RuleImportDialog.jsx';
import RuleExportDialog from '../../src/components/rules/RuleExportDialog.jsx';
import RuleTemplateDialog from '../../src/components/rules/RuleTemplateDialog.jsx';
import RuleApplyHistoryDialog from '../../src/components/rules/RuleApplyHistoryDialog.jsx';

beforeAll(() =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  )
);
afterAll(() => vi.unstubAllGlobals());
const rule = { id: 'rule-1', name: 'Tag payments' };
const groups = [
  {
    id: 'payments',
    label: 'Payments',
    items: [
      {
        id: 'high',
        name: 'High value',
        description: 'Escalate payments',
        event: 'operation.received',
        actions: []
      },
      { id: 'card', name: 'Card payments', event: 'operation.received', actions: [] }
    ]
  },
  {
    id: 'traffic',
    label: 'Traffic',
    items: [{ id: 'slow', name: 'Slow requests', event: 'operation.received', actions: [] }]
  }
];
function wrap(ui, rules) {
  return render(
    <InspectrContext.Provider value={{ client: { rules }, setToast: vi.fn() }}>
      {ui}
    </InspectrContext.Provider>
  );
}

describe('Rules auxiliary dialog contracts', () => {
  it.each([
    [RuleImportDialog, 'Import rules', {}],
    [RuleExportDialog, 'Export rules', { rule }],
    [RuleTemplateDialog, 'Start from a template', { groupedTemplates: groups }],
    [RuleApplyHistoryDialog, 'Apply “Tag payments” to history', { rule }]
  ])('exposes a modal title and Escape close for %s', async (Component, title, extra) => {
    const user = userEvent.setup();
    const close = vi.fn();
    wrap(<Component open onClose={close} onCancel={close} {...extra} />, {});
    expect(screen.getByRole('dialog', { name: title })).toBeVisible();
    await user.keyboard('{Escape}');
    expect(close).toHaveBeenCalledTimes(1);
  });
  it('searches templates in the selected group and returns the original template', async () => {
    const user = userEvent.setup();
    const select = vi.fn();
    render(
      <RuleTemplateDialog open groupedTemplates={groups} onClose={vi.fn()} onSelect={select} />
    );
    await user.type(screen.getByRole('searchbox', { name: 'Search templates' }), 'high');
    expect(screen.queryByRole('heading', { name: 'Card payments' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Traffic/ }));
    expect(screen.getByRole('searchbox')).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Use template' }));
    expect(select).toHaveBeenCalledWith(groups[1].items[0]);
  });
  it('previews real rule conditions and actions without changing the selected template', async () => {
    const user = userEvent.setup();
    const select = vi.fn();
    const template = {
      id: 'zero-retries',
      name: 'Notify on first failure',
      event: 'operation.updated',
      expression: {
        op: 'and',
        args: [
          { op: '==', left: { path: 'operation.retries' }, right: 0 },
          { op: '==', left: { path: 'operation.resolved' }, right: false }
        ]
      },
      actions: [{ type: 'tag' }, { type: 'webhook.notify' }]
    };
    render(
      <RuleTemplateDialog
        open
        groupedTemplates={[{ id: 'failures', label: 'Failures', items: [template] }]}
        onClose={vi.fn()}
        onSelect={select}
      />
    );
    const preview = within(screen.getByRole('article', { name: template.name }));
    const summary = within(preview.getByLabelText('Template summary'));
    expect(summary.getByText('operation.updated')).toBeVisible();
    expect(summary.getByText('2')).toBeVisible();
    const show = preview.getByRole('button', { name: 'Show details' });
    expect(show).toHaveAttribute('aria-expanded', 'false');
    expect(preview.getByText('Send webhook')).not.toBeVisible();
    await user.click(show);
    expect(show).toHaveAttribute('aria-expanded', 'true');
    expect(
      preview.getByText((_, element) =>
        element.tagName === 'CODE' && element.textContent === 'operation.retries == 0'
      )
    ).toBeVisible();
    expect(preview.getByText('+1 more condition')).toBeVisible();
    expect(preview.getByText('Apply tags')).toBeVisible();
    expect(preview.getByText('Send webhook')).toBeVisible();
    await user.click(preview.getByRole('button', { name: 'Hide details' }));
    expect(preview.getByText('Send webhook')).not.toBeVisible();
    await user.click(preview.getByRole('button', { name: 'Use template' }));
    expect(select).toHaveBeenCalledWith(template);
  });
  it('shows raw event names and action counts without exposing rule details by default', () => {
    const template = {
      id: 'completed',
      name: 'Completed operations',
      event: 'inspectr.operation.completed',
      actions: Array.from({ length: 7 }, () => ({ type: 'tag' }))
    };
    render(
      <RuleTemplateDialog
        open
        groupedTemplates={[{ id: 'completed', label: 'Completed', items: [template] }]}
        onClose={vi.fn()}
        onSelect={vi.fn()}
      />
    );
    const summary = within(screen.getByLabelText('Template summary'));
    expect(summary.getByText('inspectr.operation.completed')).toBeVisible();
    expect(summary.getByText('7')).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Rule details: Completed operations' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Show details' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });
  it('expands template details independently and handles incomplete and custom expressions', async () => {
    const user = userEvent.setup();
    const items = [
      { id: 'empty', name: 'Empty starter' },
      { id: 'custom', name: 'Custom starter', expression: { custom: 'expression' } }
    ];
    render(
      <RuleTemplateDialog
        open
        groupedTemplates={[{ id: 'starters', label: 'Starters', items }]}
        onClose={vi.fn()}
        onSelect={vi.fn()}
      />
    );
    const empty = within(screen.getByRole('article', { name: 'Empty starter' }));
    const summary = within(empty.getByLabelText('Template summary'));
    expect(summary.getByText('0')).toBeVisible();
    await user.click(empty.getByRole('button', { name: 'Show details' }));
    expect(empty.getByText('No event configured')).toBeVisible();
    expect(empty.getByText('No conditions configured')).toBeVisible();
    expect(empty.getByText('No actions configured')).toBeVisible();
    const custom = within(screen.getByRole('article', { name: 'Custom starter' }));
    expect(custom.getByText('Custom expression')).not.toBeVisible();
    await user.click(custom.getByRole('button', { name: 'Show details' }));
    expect(custom.getByText('Custom expression')).toBeVisible();
    await user.click(empty.getByRole('button', { name: 'Hide details' }));
    expect(empty.getByText('No actions configured')).not.toBeVisible();
    expect(custom.getByText('Custom expression')).toBeVisible();
  });
  it('validates imports, preserves failed drafts and sends overwrite with pasted YAML', async () => {
    const user = userEvent.setup();
    const importRules = vi
      .fn()
      .mockRejectedValueOnce(new Error('Invalid YAML'))
      .mockResolvedValueOnce({ rule });
    const onImport = vi.fn();
    const onImported = vi.fn();
    const onCancel = vi.fn();
    wrap(
      <RuleImportDialog open onImport={onImport} onImported={onImported} onCancel={onCancel} />,
      { importRules }
    );
    await user.click(screen.getByRole('button', { name: 'Import', exact: true }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Select a YAML file or paste YAML content.'
    );
    await user.type(screen.getByLabelText('Or paste YAML'), 'name: Imported rule');
    await user.click(screen.getByRole('checkbox', { name: 'Overwrite existing rules' }));
    await user.click(screen.getByRole('button', { name: 'Import', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid YAML');
    expect(screen.getByLabelText('Or paste YAML')).toHaveValue('name: Imported rule');
    await user.click(screen.getByRole('button', { name: 'Import', exact: true }));
    await waitFor(() => expect(onCancel).toHaveBeenCalled());
    expect(importRules).toHaveBeenLastCalledWith('name: Imported rule', { overwrite: true });
    expect(onImport).toHaveBeenCalledWith(rule);
    expect(onImported).toHaveBeenCalledTimes(1);
  });
  it('exports the selected rule and keeps export errors visible for retry', async () => {
    const user = userEvent.setup();
    const exportRules = vi.fn().mockRejectedValue(new Error('Export unavailable'));
    wrap(<RuleExportDialog open rule={rule} onClose={vi.fn()} />, { export: exportRules });
    await user.click(screen.getByRole('button', { name: 'Download rules.yaml' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Export unavailable');
    expect(exportRules).toHaveBeenCalledWith({ id: 'rule-1' });
    expect(screen.getByRole('button', { name: 'Download rules.yaml' })).toBeEnabled();
  });
  it('preserves normalized history filter payloads and scoped clear behavior', async () => {
    const user = userEvent.setup();
    const onPreview = vi.fn();
    const onApply = vi.fn();
    render(
      <RuleApplyHistoryDialog
        open
        rule={rule}
        onClose={vi.fn()}
        onPreview={onPreview}
        onApply={onApply}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Show filters' }));
    await user.type(screen.getByLabelText('Path contains'), ' /orders ');
    await user.selectOptions(screen.getByLabelText('Method'), 'POST');
    await user.click(screen.getByRole('combobox', { name: 'Add Status codes' }));
    await user.type(screen.getByRole('combobox', { name: 'Status codes search' }), '201');
    await user.keyboard('{Enter}{Escape}');
    await user.click(screen.getByRole('button', { name: 'Preview matches', exact: true }));
    expect(onPreview).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/orders', method: 'POST', statuses: [201] })
    );
    await user.click(screen.getByRole('button', { name: 'Apply now' }));
    expect(onApply).toHaveBeenCalledWith(onPreview.mock.calls[0][0]);
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await user.click(screen.getByRole('button', { name: 'Preview matches', exact: true }));
    expect(onPreview).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: undefined, path: undefined, statuses: undefined })
    );
  });
  it('shows server result aliases and zero counts without treating successful matches as empty', () => {
    render(
      <RuleApplyHistoryDialog
        open
        rule={rule}
        preview={{ matched_operations: 4, updated_operations: 0, duration_ms: 12 }}
        previewType="apply"
      />
    );
    expect(screen.getByRole('status')).toHaveTextContent('Rule applied');
    const summary = screen.getByRole('region', { name: 'Apply results' });
    expect(summary).toHaveTextContent('Matched4');
    expect(summary).toHaveTextContent('Updated0');
    expect(
      screen.queryByText('No matching operations found for the selected filters.')
    ).not.toBeInTheDocument();
  });
  it('moves focus to the result or error after a pending request completes', () => {
    const { rerender } = render(<RuleApplyHistoryDialog open rule={rule} loading />);
    rerender(<RuleApplyHistoryDialog open rule={rule} preview={{ matched: 2, updated: 0 }} />);
    expect(screen.getByRole('region', { name: 'Preview summary' })).toHaveFocus();
    rerender(<RuleApplyHistoryDialog open rule={rule} error="Request failed" />);
    expect(screen.getByRole('alert')).toHaveFocus();
  });
  it('prevents overlapping history requests while preview or apply is pending', () => {
    render(<RuleApplyHistoryDialog open rule={rule} loading onClose={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Previewing…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Apply now' })).toBeDisabled();
  });
});
