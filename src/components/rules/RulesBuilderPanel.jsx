import { Textarea } from '../ui/textarea';
import React, { useEffect, useId, useRef } from 'react';
import { Field as SwitchField, Description } from '@headlessui/react';
import { RiAddLine, RiArrowUpSLine, RiArrowDownSLine, RiDeleteBinLine } from '@remixicon/react';
import { aggregatorOptions, valueTypeOptions } from '../../utils/rulesHelpers.js';
import ParamInput from '../inputs/ParamInput.jsx';
import JsonPathPicker from '../JsonPathPicker.jsx';
import { OperatorSelect, OperatorValueInput } from '../inputs/operators/index.js';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Switch } from '../ui/switch';
import { FieldGroup, Field, FieldLabel, FieldDescription } from '../ui/field';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';
import RuleStepIcon from './RuleStepIcon.jsx';
import '../../styles/rules.css';

function MoveButtons({ label, onMoveUp, onMoveDown, disableUp, disableDown }) {
  return (
    <div className="rule-move-buttons">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Move ${label} up`}
        onClick={onMoveUp}
        disabled={disableUp}
      >
        <RiArrowUpSLine />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Move ${label} down`}
        onClick={onMoveDown}
        disabled={disableDown}
      >
        <RiArrowDownSLine />
      </Button>
    </div>
  );
}
function FlowSection({ variant, title, description, controls, children }) {
  return (
    <section className={`rule-flow-section rule-flow-${variant}`}>
      <header>
        <RuleStepIcon variant={variant} />
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        {controls && <div className="rule-flow-controls">{controls}</div>}
      </header>
      <div className="rule-flow-content">{children}</div>
    </section>
  );
}
export default function RulesBuilderPanel({
  form,
  events,
  selectedEventDescription,
  actionsCatalog,
  isEditing,
  saving,
  formErrors = [],
  onSubmit,
  onReset,
  onFieldChange,
  onConditionChange,
  onAddCondition,
  onRemoveCondition,
  onMoveCondition,
  onActionTypeChange,
  onActionParamChange,
  onAddAction,
  onRemoveAction,
  onMoveAction,
  operatorOptions,
  formId,
  hideFooter = false
}) {
  const id = useId();
  const errorsRef = useRef(null);
  const availableOperators = Array.isArray(operatorOptions) ? operatorOptions : [];
  useEffect(() => {
    if (formErrors.length) errorsRef.current?.focus();
  }, [formErrors]);
  return (
    <form
      id={formId}
      className="rule-editor"
      onSubmit={onSubmit}
      aria-label={isEditing ? 'Edit rule' : 'Create rule'}
      aria-busy={saving || undefined}
    >
      {formErrors.length > 0 && (
        <div ref={errorsRef} className="rules-validation" role="alert" tabIndex={-1}>
          <h3>Unable to save rule</h3>
          <ul>
            {formErrors.map((issue, index) => (
              <li key={index}>{issue}</li>
            ))}
          </ul>
        </div>
      )}
      <fieldset disabled={saving} className="rule-editor-fields">
        <legend className="sr-only">Rule configuration</legend>
        <FieldGroup className="rule-identity-fields">
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>Rule name</FieldLabel>
            <Input
              id={`${id}-name`}
              value={form.name}
              onChange={(event) => onFieldChange('name', event.target.value)}
              placeholder="E.g. Escalate high-value payments"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-description`}>
              Description <span className="rule-optional">(optional)</span>
            </FieldLabel>
            <Textarea
              id={`${id}-description`}
              rows={2}
              value={form.description}
              onChange={(event) => onFieldChange('description', event.target.value)}
              placeholder="What does this rule do?"
            />
          </Field>
          <div className="rule-identity-options">
            <Field className="rule-priority-field">
              <FieldLabel htmlFor={`${id}-priority`}>Priority</FieldLabel>
              <Input
                id={`${id}-priority`}
                type="number"
                className="max-w-25"
                value={form.priority}
                onChange={(event) => onFieldChange('priority', event.target.value)}
              />
            </Field>
            <SwitchField as={Field} className="rule-status-field">
              <div>
                <FieldLabel htmlFor={`${id}-active`}>Rule is active</FieldLabel>
                <Description as={FieldDescription}>
                  Run this rule when its event and conditions match.
                </Description>
              </div>
              <Switch
                id={`${id}-active`}
                checked={form.active}
                onCheckedChange={(checked) => onFieldChange('active', checked)}
                disabled={saving}
              />
            </SwitchField>
          </div>
        </FieldGroup>
        <FlowSection variant="event" title="Event" description="Choose when this rule runs.">
          <Field>
            <FieldLabel htmlFor={`${id}-event`}>Event trigger</FieldLabel>
            <Select
              value={form.event || '__no-events__'}
              onValueChange={(value) =>
                onFieldChange('event', value === '__no-events__' ? '' : value)
              }
            >
              <SelectTrigger id={`${id}-event`} aria-label="Event trigger">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {events.length === 0 ? (
                  <SelectItem value="__no-events__" disabled>
                    No events available
                  </SelectItem>
                ) : (
                  events.map((item) => (
                    <SelectItem key={item.type} value={item.type}>
                      {item.label || item.name || item.type}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {events.length > 0 && (
              <FieldDescription>
                {selectedEventDescription || 'Select the event to monitor.'}
              </FieldDescription>
            )}
          </Field>
        </FlowSection>
        <FlowSection
          variant="condition"
          title="Conditions"
          description="Match the operations this rule applies to."
          controls={
            <Field>
              <FieldLabel className="sr-only" htmlFor={`${id}-logic`}>
                Condition Logic
              </FieldLabel>
              <div className="rule-logic-select">
                <Select
                  value={form.expressionType}
                  onValueChange={(value) => onFieldChange('expressionType', value)}
                >
                  <SelectTrigger id={`${id}-logic`} aria-label="Condition Logic">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {aggregatorOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </Field>
          }
        >
          {form.conditions.map((condition, index) => {
            const prefix = `${id}-condition-${index}`;
            const selectedOperator =
              availableOperators.find((option) => option.value === condition.operator) ||
              availableOperators[0];
            const valueRequired = selectedOperator?.valueRequired !== false;
            return (
              <fieldset className="rule-config-row" key={index}>
                <legend>Condition {index + 1}</legend>
                <div className="rule-config-heading">
                  <span>Condition {index + 1}</span>
                  <MoveButtons
                    label={`condition ${index + 1}`}
                    onMoveUp={() => onMoveCondition(index, index - 1)}
                    onMoveDown={() => onMoveCondition(index, index + 1)}
                    disableUp={index === 0}
                    disableDown={index === form.conditions.length - 1}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove condition ${index + 1}`}
                    title="Remove condition"
                    disabled={form.conditions.length === 1}
                    onClick={() => onRemoveCondition(index)}
                  >
                    <RiDeleteBinLine />
                  </Button>
                </div>
                <div className="rule-condition-grid">
                  <Field className="rule-path-field">
                    <FieldLabel htmlFor={`${prefix}-path`}>
                      JSON path<span className="sr-only"> for condition {index + 1}</span>
                    </FieldLabel>
                    <JsonPathPicker
                      id={`${prefix}-path`}
                      value={condition.path}
                      onChange={(value) => onConditionChange(index, 'path', value)}
                      placeholder="$.request.path"
                      browseButtonLabel="Browse"
                      enablePreview
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`${prefix}-operator`}>
                      Operator<span className="sr-only"> for condition {index + 1}</span>
                    </FieldLabel>
                    <OperatorSelect
                      id={`${prefix}-operator`}
                      value={condition.operator}
                      options={availableOperators}
                      onChange={(value) => onConditionChange(index, 'operator', value)}
                      disabled={saving || !availableOperators.length}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`${prefix}-type`}>
                      <span className="sr-only">Condition {index + 1} </span>Value type
                    </FieldLabel>
                    <Select
                      value={condition.valueType}
                      disabled={!valueRequired}
                      onValueChange={(value) => onConditionChange(index, 'valueType', value)}
                    >
                      <SelectTrigger
                        id={`${prefix}-type`}
                        aria-label={`Condition ${index + 1} value type`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {valueTypeOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field className="rule-value-field">
                    <FieldLabel htmlFor={`${prefix}-value`}>
                      Compare value<span className="sr-only"> for condition {index + 1}</span>
                    </FieldLabel>
                    <OperatorValueInput
                      id={`${prefix}-value`}
                      value={condition.value}
                      valueType={condition.valueType}
                      valueRequired={valueRequired}
                      multiValue={selectedOperator?.multiValue === true}
                      onChange={(value) => onConditionChange(index, 'value', value)}
                    />
                  </Field>
                </div>
              </fieldset>
            );
          })}
          <Button type="button" variant="outline" size="sm" onClick={onAddCondition}>
            <RiAddLine />
            Add condition
          </Button>
        </FlowSection>
        <FlowSection
          variant="action"
          title="Actions"
          description="Run these actions in order when conditions match."
        >
          {form.actions.map((action, index) => {
            const matchedDefinition = actionsCatalog.find((item) => item.type === action.type);
            const definition = matchedDefinition || { params: [] };
            const isImpacted = !matchedDefinition && Boolean(action.type);
            const actionTypeId = `${id}-action-${index}-type`;
            return (
              <fieldset className="rule-config-row" key={action.id}>
                <legend>Action {index + 1}</legend>
                <div className="rule-config-heading">
                  <span>Action {index + 1}</span>
                  <MoveButtons
                    label={`action ${index + 1}`}
                    onMoveUp={() => onMoveAction(action.id, index - 1)}
                    onMoveDown={() => onMoveAction(action.id, index + 1)}
                    disableUp={index === 0}
                    disableDown={index === form.actions.length - 1}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove action ${index + 1}`}
                    title="Remove action"
                    disabled={form.actions.length === 1}
                    onClick={() => onRemoveAction(action.id)}
                  >
                    <RiDeleteBinLine />
                  </Button>
                </div>
                <Field>
                  <FieldLabel htmlFor={actionTypeId}>
                    <span className="sr-only">Action {index + 1} </span>Type
                  </FieldLabel>
                  <Select
                    value={action.type || '__no-actions__'}
                    onValueChange={(value) =>
                      onActionTypeChange(action.id, value === '__no-actions__' ? '' : value)
                    }
                  >
                    <SelectTrigger id={actionTypeId} aria-label={`Action ${index + 1} type`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {!actionsCatalog.length && (
                        <SelectItem value="__no-actions__" disabled>
                          No actions available
                        </SelectItem>
                      )}
                      {isImpacted && <SelectItem value={action.type}>{action.type}</SelectItem>}
                      {actionsCatalog.map((item) => {
                        const label = item.label || item.name;
                        return (
                          <SelectItem key={item.type} value={item.type}>
                            {label && label !== item.type ? `${label} (${item.type})` : item.type}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  {definition.description && (
                    <FieldDescription>{definition.description}</FieldDescription>
                  )}
                </Field>
                {isImpacted && (
                  <div className="rules-notice" role="alert">
                    <div>
                      <strong>Action unavailable</strong>
                      <p>
                        This connector is disabled. Its configuration is kept when you save, but the
                        action is skipped until the connector is enabled again.
                      </p>
                    </div>
                  </div>
                )}
                <div className="rule-action-params">
                  {(definition.params || []).map((param) => {
                    if (param.hidden) return null;
                    const fieldId = `${action.id}-${param.name}`;
                    const currentValue = action.params?.[param.name];
                    const isObject = param.type === 'object' || param.input === 'object';

                    // Object input with variants (e.g., provider_options driven by provider)
                    if (isObject && Array.isArray(param.variants) && param.variants.length) {
                      const controllerValue = action.params?.provider; // convention from API example
                      const selectedVariant = param.variants.find(
                        (v) => v.value === controllerValue
                      );
                      const objectValue =
                        currentValue && typeof currentValue === 'object' ? currentValue : {};
                      return (
                        <fieldset key={param.name} className="rule-param-group">
                          <legend className="rule-field-label">
                            {param.label || param.name}
                            {param.required && <span aria-hidden="true"> *</span>}
                          </legend>
                          {!controllerValue ? (
                            <p className="rule-field-hint">
                              Select a provider to configure options.
                            </p>
                          ) : !selectedVariant ? (
                            <p className="rule-field-hint">
                              No options available for provider "{controllerValue}".
                            </p>
                          ) : (
                            <div className="rule-param-variant">
                              {selectedVariant.description && (
                                <p className="rule-field-hint">{selectedVariant.description}</p>
                              )}
                              {(selectedVariant.params || []).map((sub) => {
                                if (sub.hidden) return null;
                                const subId = `${fieldId}-${sub.name}`;
                                const subValue = objectValue?.[sub.name];
                                const setSubValue = (val) => {
                                  onActionParamChange(action.id, param.name, {
                                    ...objectValue,
                                    [sub.name]: val
                                  });
                                };
                                return (
                                  <ParamInput
                                    key={sub.name}
                                    id={subId}
                                    descriptor={sub}
                                    provider={action.params?.provider}
                                    value={subValue}
                                    onChange={(val) => setSubValue(val)}
                                  />
                                );
                              })}
                            </div>
                          )}
                          {(param.description || param.help) && (
                            <p className="rule-field-hint">{param.description || param.help}</p>
                          )}
                        </fieldset>
                      );
                    }

                    return (
                      <ParamInput
                        key={param.name}
                        id={fieldId}
                        descriptor={param}
                        provider={action.params?.provider}
                        value={currentValue}
                        onChange={(val) => onActionParamChange(action.id, param.name, val)}
                      />
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
          <Button type="button" variant="outline" size="sm" onClick={onAddAction}>
            <RiAddLine />
            Add action
          </Button>
        </FlowSection>
      </fieldset>
      {!hideFooter && (
        <footer className="rule-editor-footer">
          <Button type="button" variant="outline" size="sm" onClick={onReset} disabled={saving}>
            {isEditing ? 'Cancel edit' : 'Reset'}
          </Button>
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? 'Saving…' : isEditing ? 'Update rule' : 'Save rule'}
          </Button>
        </footer>
      )}
    </form>
  );
}
