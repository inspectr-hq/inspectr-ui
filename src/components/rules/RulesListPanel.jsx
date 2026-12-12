import React, { useId, useMemo } from 'react';
import {
  RiAddLine,
  RiArrowDownSLine,
  RiRestartLine,
  RiUploadLine,
  RiDownloadLine,
  RiFileCopyLine,
  RiPencilLine,
  RiDeleteBinLine,
  RiPauseLine,
  RiPlayLine,
  RiCheckboxCircleLine,
  RiCheckboxBlankCircleLine,
  RiFlashlightLine
} from '@remixicon/react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  aggregatorHints,
  extractConditions,
  formatConditionValue,
  getActionDisplayName,
  formatActionParams,
  formatUpdateLabel
} from '../../utils/rulesHelpers.js';
import ListPagination from '../ListPagination.jsx';
import RuleStepIcon from './RuleStepIcon.jsx';
import '../../styles/rules.css';

const buildRuleSteps = (rule, eventMap, operatorLabelMap) => {
  const aggregator = String(rule.expression?.op || 'and').toLowerCase();
  const aggregatorText = aggregatorHints[aggregator];
  const eventMeta = eventMap[rule.event] || {};
  const eventTitle = eventMeta.name || rule.event;
  const eventDescriptionParts = [rule.description, eventMeta.description, aggregatorText].filter(
    Boolean
  );

  const steps = [
    {
      variant: 'event',
      title: eventTitle,
      description: eventDescriptionParts.join(' · ')
    }
  ];

  const conditions = extractConditions(rule.expression);
  conditions.forEach((condition, index) => {
    const operatorLabel = operatorLabelMap?.[condition.op] || condition.op;
    const valueText = formatConditionValue(condition.right);
    const descriptionParts = [];
    if (condition.left?.path) descriptionParts.push(condition.left.path);
    if (condition.right?.path) descriptionParts.push(`Compare to ${condition.right.path}`);
    steps.push({
      variant: 'condition',
      title: `Condition ${index + 1}: ${operatorLabel} ${valueText}`,
      description: descriptionParts.join(' · ')
    });
  });

  (rule.actions || []).forEach((action, index) => {
    steps.push({
      variant: 'action',
      title: `Action ${index + 1}: ${getActionDisplayName(action.type)}`,
      description: formatActionParams(action.params)
    });
  });

  return steps;
};

// Prepare a duplicated rule: drop id, rename, and default to inactive
const makeCopyForCreate = (rule) => {
  if (!rule || typeof rule !== 'object') return null;
  const { id, updated_at, created_at, ...rest } = rule;
  const baseName = rule.name || 'Untitled rule';
  const copyName = `Copy of ${baseName}`;
  return { ...rest, name: copyName, active: false };
};

export default function RulesListPanel({
  rules = [],
  events = [],
  loading,
  error,
  isRefreshing,
  openRuleId,
  onToggleRule,
  onRefresh,
  onEditRule,
  onDeleteRule,
  onCreateRule,
  onStartFromTemplate,
  onApplyHistory,
  actionsDisabled = false,
  onDuplicateRule,
  onPauseRule,
  onExportRule,
  onImportRule,
  meta,
  licenseUsage = null,
  onPageChange,
  paginationAlwaysShow = false,
  operatorLabelMap = {}
}) {
  const id = useId();
  const eventMap = useMemo(
    () => Object.fromEntries(events.map((event) => [event.type, event])),
    [events]
  );
  const total = typeof meta?.total === 'number' ? meta.total : rules.length;
  const limit = Number.isFinite(licenseUsage?.limit) ? licenseUsage.limit : null;
  const used = Number.isFinite(licenseUsage?.used) ? licenseUsage.used : total;
  const limitReached = limit !== null && used >= limit;
  const unavailable = actionsDisabled || loading;
  return (
    <section className="rules-panel" aria-label="Rules">
      <header className="rules-panel-header">
        <div className="rules-heading">
          <div className="rules-title">
            <RiFlashlightLine aria-hidden="true" />
            <h2>Rules</h2>
            <Badge
              variant="secondary"
              aria-label={limit !== null ? `${used} of ${limit} rules used` : `${used} rules`}
            >
              {limit !== null ? `${used}/${limit}` : used}
            </Badge>
          </div>
          <p>Automate how Inspectr handles captured operations.</p>
        </div>
        <div className="rules-toolbar">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onImportRule}
            disabled={unavailable}
          >
            <RiUploadLine data-icon="inline-start" />
            Import rule
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onStartFromTemplate}
            disabled={unavailable}
          >
            Start from template
          </Button>
          <Button type="button" size="sm" onClick={onCreateRule} disabled={unavailable}>
            <RiAddLine data-icon="inline-start" />
            Add rule
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label={isRefreshing ? 'Refreshing rules' : 'Refresh rules'}
            title="Refresh rules"
            disabled={isRefreshing || loading}
            onClick={onRefresh}
          >
            <RiRestartLine />
          </Button>
        </div>
      </header>
      {limitReached && (
        <div className="rules-notice" role="status">
          <div>
            <strong>Rules limit reached</strong>
            <p>You have used all available rules within your plan.</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <a href="https://inspectr.dev/pricing" target="_blank" rel="noreferrer noopener">
              View plans
            </a>
          </Button>
        </div>
      )}
      {loading ? (
        <p className="rules-state" role="status">
          Loading rules…
        </p>
      ) : error ? (
        <p className="rules-state rules-error" role="alert">
          {error}
        </p>
      ) : rules.length === 0 ? (
        <div className="rules-empty">
          <RiFlashlightLine aria-hidden="true" />
          <h3>Get started with rules</h3>
          <p>Match an operation, then tag it, send a notification, or trigger an action.</p>
          <div className="rules-toolbar">
            <Button type="button" size="sm" onClick={onCreateRule} disabled={unavailable}>
              Add rule
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onStartFromTemplate}
              disabled={unavailable}
            >
              Start from template
            </Button>
          </div>
        </div>
      ) : (
        <div className="rules-list">
          {rules.map((rule, index) => {
            const isOpen = openRuleId === rule.id;
            const steps = buildRuleSteps(rule, eventMap, operatorLabelMap);
            const updated = formatUpdateLabel(rule.updated_at || rule.created_at);
            const triggerId = `${id}-rule-${index}`;
            return (
              <article className="rule-row" key={rule.id || rule.name}>
                <h3>
                  <button
                    type="button"
                    id={triggerId}
                    aria-expanded={isOpen}
                    aria-controls={`${triggerId}-content`}
                    onClick={() => onToggleRule?.(isOpen ? null : rule.id)}
                    className="rule-row-trigger"
                  >
                    <span className="rule-row-identity">
                      <span className="rule-row-name">{rule.name}</span>
                      <span className="rule-row-description">
                        {rule.description || 'No description provided'}
                      </span>
                    </span>
                    <Badge variant={rule.active ? 'success' : 'secondary'}>
                      {rule.active ? (
                        <RiCheckboxCircleLine aria-hidden="true" />
                      ) : (
                        <RiCheckboxBlankCircleLine aria-hidden="true" />
                      )}
                      {rule.active ? 'Live' : 'Inactive'}
                    </Badge>
                    <RiArrowDownSLine className="rule-disclosure" aria-hidden="true" />
                  </button>
                </h3>
                {isOpen && (
                  <div
                    id={`${triggerId}-content`}
                    role="region"
                    aria-label={rule.name}
                    className="rule-row-content"
                  >
                    <ol className="rule-steps" aria-label="Rule steps">
                      {steps.map((step, stepIndex) => (
                        <li key={stepIndex}>
                          <RuleStepIcon variant={step.variant} />
                          <div>
                            <p className="rule-step-title">{step.title}</p>
                            {step.description && (
                              <p className="rule-step-description">{step.description}</p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                    <footer className="rule-row-footer">
                      <time>{updated ? `Updated ${updated}` : 'Updated recently'}</time>
                      <div className="rules-toolbar">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onApplyHistory?.(rule)}
                          disabled={unavailable}
                        >
                          Apply to history
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label="Edit rule"
                          onClick={() => onEditRule?.(rule)}
                          disabled={unavailable}
                        >
                          <RiPencilLine />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          title="Duplicate rule"
                          aria-label="Duplicate rule"
                          disabled={unavailable}
                          onClick={() => {
                            const copy = makeCopyForCreate(rule);
                            if (copy) (onDuplicateRule || onCreateRule)?.(copy);
                          }}
                        >
                          <RiFileCopyLine />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          title="Export rule"
                          aria-label="Export rule"
                          onClick={() => onExportRule?.(rule)}
                        >
                          <RiDownloadLine />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          title={rule.active ? 'Pause rule' : 'Activate rule'}
                          aria-label={rule.active ? 'Pause rule' : 'Activate rule'}
                          disabled={unavailable}
                          onClick={() => onPauseRule?.(rule)}
                        >
                          {rule.active ? <RiPauseLine /> : <RiPlayLine />}
                          {rule.active ? 'Pause' : 'Activate'}
                        </Button>
                        <Button
                          type="button"
                          variant="destructiveOutline"
                          size="icon-sm"
                          title="Delete rule"
                          aria-label="Delete rule"
                          onClick={() => onDeleteRule?.(rule)}
                          disabled={loading}
                        >
                          <RiDeleteBinLine />
                        </Button>
                      </div>
                    </footer>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      {meta && (
        <ListPagination
          meta={meta}
          onPageChange={onPageChange}
          alwaysShow={paginationAlwaysShow}
          compact
          ariaLabel="Rules pagination"
        />
      )}
    </section>
  );
}
