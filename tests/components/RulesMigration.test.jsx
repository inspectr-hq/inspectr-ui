import React, { useState } from 'react';
import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RulesListPanel from '../../src/components/rules/RulesListPanel.jsx';
import RulesBuilderPanel from '../../src/components/rules/RulesBuilderPanel.jsx';
import RuleBuilderDialog from '../../src/components/rules/RuleBuilderDialog.jsx';
import { ProviderOptions } from '../../stories/RulesBuilderPanel.stories.jsx';
import {
  mockRules,
  mockEvents,
  mockActionsCatalog,
  mockOperatorOptions,
  createMockBuilderForm
} from '../../stories/rulesMocks.js';

beforeAll(() =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  )
);
afterAll(() => vi.unstubAllGlobals());

const listProps = () => ({
  rules: mockRules,
  events: mockEvents,
  onToggleRule: vi.fn(),
  onCreateRule: vi.fn(),
  onStartFromTemplate: vi.fn(),
  onImportRule: vi.fn(),
  onEditRule: vi.fn(),
  onDeleteRule: vi.fn(),
  onPauseRule: vi.fn(),
  onExportRule: vi.fn(),
  onApplyHistory: vi.fn(),
  onDuplicateRule: vi.fn()
});
const builderProps = () => ({
  form: createMockBuilderForm(),
  events: mockEvents,
  actionsCatalog: mockActionsCatalog,
  operatorOptions: mockOperatorOptions,
  formErrors: [],
  onSubmit: vi.fn((e) => e.preventDefault()),
  onFieldChange: vi.fn(),
  onConditionChange: vi.fn(),
  onMoveCondition: vi.fn(),
  onRemoveCondition: vi.fn(),
  onAddCondition: vi.fn(),
  onActionTypeChange: vi.fn(),
  onActionParamChange: vi.fn(),
  onMoveAction: vi.fn(),
  onRemoveAction: vi.fn(),
  onAddAction: vi.fn()
});

describe('Rules migration contracts', () => {
  it('exposes disclosure state and retains every expanded rule action', async () => {
    const user = userEvent.setup();
    const props = listProps();
    render(<RulesListPanel {...props} openRuleId={mockRules[0].id} />);
    const trigger = screen.getByRole('button', { name: new RegExp(mockRules[0].name) });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: mockRules[0].name })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Edit rule' }));
    expect(props.onEditRule).toHaveBeenCalledWith(mockRules[0]);
    await user.click(screen.getByRole('button', { name: 'Apply to history' }));
    expect(props.onApplyHistory).toHaveBeenCalledWith(mockRules[0]);
    await user.click(screen.getByRole('button', { name: 'Export rule' }));
    expect(props.onExportRule).toHaveBeenCalledWith(mockRules[0]);
    await user.click(screen.getByRole('button', { name: 'Pause rule' }));
    expect(props.onPauseRule).toHaveBeenCalledWith(mockRules[0]);
    await user.click(screen.getByRole('button', { name: 'Delete rule' }));
    expect(props.onDeleteRule).toHaveBeenCalledWith(mockRules[0]);
    await user.click(screen.getByRole('button', { name: 'Duplicate rule' }));
    const copy = props.onDuplicateRule.mock.calls[0][0];
    expect(copy).toMatchObject({
      name: `Copy of ${mockRules[0].name}`,
      active: false,
      expression: mockRules[0].expression
    });
    expect(copy).not.toHaveProperty('id');
    expect(copy).not.toHaveProperty('created_at');
    await user.click(trigger);
    expect(props.onToggleRule).toHaveBeenCalledWith(null);
  });
  it('announces errors and prevents catalog-dependent actions while unavailable', () => {
    render(
      <RulesListPanel {...listProps()} rules={[]} error="Rules unavailable" actionsDisabled />
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Rules unavailable');
    expect(screen.getByRole('button', { name: 'Add rule' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Start from template' })).toBeDisabled();
  });
  it('keeps a single event control and labels per-condition and action inputs', async () => {
    const user = userEvent.setup();
    const props = builderProps();
    render(<RulesBuilderPanel {...props} />);
    expect(screen.getAllByRole('combobox', { name: 'Event trigger' })).toHaveLength(1);
    await user.click(screen.getByRole('combobox', { name: 'Event trigger' }));
    await user.click(screen.getByRole('option', { name: mockEvents[1].name }));
    expect(props.onFieldChange).toHaveBeenCalledWith('event', mockEvents[1].type);
    await user.click(screen.getByRole('combobox', { name: 'Condition 1 value type' }));
    await user.click(screen.getByRole('option', { name: 'Number', exact: true }));
    expect(props.onConditionChange).toHaveBeenCalledWith(0, 'valueType', 'number');
    await user.click(screen.getByRole('button', { name: 'Move condition 1 down' }));
    expect(props.onMoveCondition).toHaveBeenCalledWith(0, 1);
    await user.click(screen.getByRole('button', { name: 'Move action 2 up' }));
    expect(props.onMoveAction).toHaveBeenCalledWith(props.form.actions[1].id, 0);
    expect(screen.getByLabelText('Action 1 Type')).toBeVisible();
  });
  it('updates rule priority and active state without submitting the editor', async () => {
    const user = userEvent.setup();
    const props = builderProps();
    render(<RulesBuilderPanel {...props} isEditing />);
    const priority = screen.getByRole('spinbutton', { name: 'Priority' });
    await user.clear(priority);
    expect(props.onFieldChange).toHaveBeenLastCalledWith('priority', '');
    const activeSwitch = screen.getByRole('switch', { name: 'Rule is active' });
    expect(activeSwitch).toHaveAccessibleDescription(
      'Run this rule when its event and conditions match.'
    );
    await user.click(activeSwitch);
    expect(props.onFieldChange).toHaveBeenLastCalledWith('active', !props.form.active);
    expect(props.onSubmit).not.toHaveBeenCalled();
  });
  it('retains unavailable connector configuration and renders provider fields', async () => {
    const user = userEvent.setup();
    const props = builderProps();
    props.form.actions = [{ id: 'offline', type: 'offline.action', params: { secret: 'keep' } }];
    render(<RulesBuilderPanel {...props} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Action unavailable');
    const actionType = screen.getByRole('combobox', { name: 'Action 1 type' });
    expect(actionType).toHaveTextContent('offline.action');
    await user.click(actionType);
    expect(screen.getByRole('option', { name: 'offline.action', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await user.keyboard('{Escape}');
    expect(props.onActionTypeChange).not.toHaveBeenCalled();
    expect(props.onActionParamChange).not.toHaveBeenCalled();
  });
  it('preserves nested provider values, including zero and false, when a sibling is edited', async () => {
    const user = userEvent.setup();
    const props = { ...builderProps(), ...ProviderOptions.args, onActionParamChange: vi.fn() };
    function ProviderEditor() {
      const [form, setForm] = useState(props.form);
      return (
        <RulesBuilderPanel
          {...props}
          form={form}
          onActionParamChange={(actionId, name, value) => {
            props.onActionParamChange(actionId, name, value);
            setForm((previous) => ({
              ...previous,
              actions: previous.actions.map((action) =>
                action.id === actionId
                  ? { ...action, params: { ...action.params, [name]: value } }
                  : action
              )
            }));
          }}
        />
      );
    }
    render(<ProviderEditor />);
    expect(screen.getByLabelText('Retries')).toHaveValue(0);
    expect(screen.getByLabelText('Reply in thread')).not.toBeChecked();
    await user.clear(screen.getByLabelText('Channel*'));
    await user.type(screen.getByLabelText('Channel*'), '#alerts');
    expect(props.onActionParamChange).toHaveBeenLastCalledWith(
      'provider-action',
      'provider_options',
      { channel: '#alerts', retries: 0, threaded: false }
    );
  });
  it('disables editing and duplicate submit while saving', () => {
    render(<RulesBuilderPanel {...builderProps()} saving />);
    expect(screen.getByLabelText('Rule name')).toBeDisabled();
    expect(screen.getByRole('spinbutton', { name: 'Priority' })).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Rule is active' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add action' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  });
  it('focuses validation errors after submit without dropping form values', () => {
    const props = builderProps();
    const { rerender } = render(<RulesBuilderPanel {...props} />);
    rerender(<RulesBuilderPanel {...props} formErrors={['Condition 2 is missing a value.']} />);
    expect(screen.getByRole('alert')).toHaveFocus();
    expect(screen.getByRole('alert')).toHaveTextContent('Condition 2 is missing a value.');
    expect(screen.getByLabelText('Rule name')).toHaveValue(props.form.name);
  });
  it('traps modal focus, closes with Escape and returns focus to its trigger', async () => {
    const user = userEvent.setup();
    function Example() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open builder</button>
          <RuleBuilderDialog open={open} onClose={() => setOpen(false)} title="Create rule">
            <input aria-label="Example field" />
          </RuleBuilderDialog>
        </>
      );
    }
    render(<Example />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open builder' }));
    const dialog = screen.getByRole('dialog', { name: 'Create rule' });
    await user.tab();
    expect(dialog).toContainElement(document.activeElement);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open builder' })).toHaveFocus();
  });
});
