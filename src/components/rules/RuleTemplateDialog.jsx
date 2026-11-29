// src/components/rules/RuleTemplateDialog.jsx
import React, { useId } from 'react';
import RuleDialog from './RuleDialog.jsx';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { RiArrowDownLine, RiFilter3Line, RiPlayCircleLine } from '@remixicon/react';
import {
  extractConditions,
  formatConditionValue,
  getActionDisplayName
} from '../../utils/rulesHelpers.js';

const templateActionNames = {
  tag: 'Apply tags',
  tag_dynamic: 'Apply dynamic tags',
  notification: 'Send notification',
  'webhook.notify': 'Send webhook'
};

function TemplatePreview({ template }) {
  const conditions = extractConditions(template.expression);
  const condition = conditions[0];
  const actions = template.actions || [];
  return (
    <dl className="rule-template-preview">
      <div>
        <dt>
          <RiArrowDownLine aria-hidden="true" />
          When
        </dt>
        <dd>
          <Badge variant="warning" size="xs">
            <code>{template.event || 'No event configured'}</code>
          </Badge>
        </dd>
      </div>
      <div>
        <dt>
          <RiFilter3Line aria-hidden="true" />
          Match
        </dt>
        <dd>
          {condition ? (
            <>
              <code className="rule-template-condition">
                {condition.left?.path || 'Expression'} <span>{condition.op}</span>
                {Object.hasOwn(condition, 'right') && (
                  <> {condition.right?.path || formatConditionValue(condition.right)}</>
                )}
              </code>
              {conditions.length > 1 && (
                <span className="rule-template-more">
                  +{conditions.length - 1} more{' '}
                  {conditions.length === 2 ? 'condition' : 'conditions'}
                </span>
              )}
            </>
          ) : (
            <span className="rule-template-more">
              {template.expression ? 'Custom expression' : 'No conditions configured'}
            </span>
          )}
        </dd>
      </div>
      <div>
        <dt>
          <RiPlayCircleLine aria-hidden="true" />
          Then
        </dt>
        <dd>
          {actions.length ? (
            actions.map((action, index) => (
              <Badge key={index} variant="success" size="xs">
                {templateActionNames[action.type] || getActionDisplayName(action.type || 'Action')}
              </Badge>
            ))
          ) : (
            <span className="rule-template-more">No actions configured</span>
          )}
        </dd>
      </div>
    </dl>
  );
}

export default function RuleTemplateDialog({
  open,
  groupedTemplates = [],
  loading,
  error,
  onClose,
  onRetry,
  onSelect
}) {
  const id = useId();
  const [selectedGroupId, setSelectedGroupId] = React.useState(null);
  const [searchTerm, setSearchTerm] = React.useState('');

  React.useEffect(() => {
    if (!open) {
      setSelectedGroupId(null);
      setSearchTerm('');
      return;
    }

    if (groupedTemplates.length === 0) {
      setSelectedGroupId(null);
      return;
    }

    const hasSelectedGroup = groupedTemplates.some((group) => group.id === selectedGroupId);

    if (!hasSelectedGroup) {
      setSelectedGroupId(groupedTemplates[0]?.id ?? null);
    }
  }, [open, groupedTemplates, selectedGroupId]);

  const selectedGroup = React.useMemo(
    () => groupedTemplates.find((group) => group.id === selectedGroupId) ?? null,
    [groupedTemplates, selectedGroupId]
  );

  const filteredTemplates = React.useMemo(() => {
    if (!selectedGroup) return [];

    if (!searchTerm.trim()) {
      return selectedGroup.items;
    }

    const lowerSearch = searchTerm.toLowerCase();

    return selectedGroup.items.filter((template) => {
      const name = template.name?.toLowerCase() ?? '';
      const description = template.description?.toLowerCase() ?? '';

      return name.includes(lowerSearch) || description.includes(lowerSearch);
    });
  }, [selectedGroup, searchTerm]);

  return (
    <RuleDialog
      open={open}
      title="Start from a template"
      description="Choose a starter rule, then customise its conditions and actions."
      onClose={onClose}
      closeLabel="Close template dialog"
      size="wide"
    >
      {loading ? (
        <p className="rule-dialog-state" role="status">
          Loading templates…
        </p>
      ) : error ? (
        <div className="rule-dialog-state">
          <p role="alert" className="rules-error">
            {error}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : !groupedTemplates.length ? (
        <p className="rule-dialog-state">No templates available right now.</p>
      ) : (
        <div className="rule-template-browser">
          <nav aria-label="Template groups" className="rule-template-groups">
            <h3>Template groups</h3>
            {groupedTemplates.map((group) => (
              <button
                type="button"
                key={group.id}
                className="rule-template-group"
                aria-pressed={group.id === selectedGroupId}
                onClick={() => {
                  setSelectedGroupId(group.id);
                  setSearchTerm('');
                }}
              >
                <span>
                  <strong>{group.label}</strong>
                  {group.description && <span>{group.description}</span>}
                </span>
                <Badge variant="secondary">{group.items.length}</Badge>
              </button>
            ))}
          </nav>
          <section className="rule-template-results" aria-label="Templates">
            <header>
              <div>
                <h3>{selectedGroup?.label || 'Select a group'}</h3>
                {selectedGroup?.description && <p>{selectedGroup.description}</p>}
              </div>
              <label className="sr-only" htmlFor={`${id}-search`}>
                Search templates
              </label>
              <Input
                id={`${id}-search`}
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search templates"
              />
            </header>
            {!selectedGroup ? (
              <p className="rule-dialog-state">Select a group to view its templates.</p>
            ) : !filteredTemplates.length ? (
              <p className="rule-dialog-state" role="status">
                No templates match your search in this group.
              </p>
            ) : (
              <div className="rule-template-list">
                {filteredTemplates.map((template, index) => (
                  <article
                    key={template.id}
                    className="rule-template-item"
                    aria-labelledby={`${id}-template-${index}`}
                  >
                    <header>
                      <div>
                        <h4 id={`${id}-template-${index}`}>{template.name}</h4>
                        {template.description && <p>{template.description}</p>}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onSelect(template)}
                      >
                        Use template
                      </Button>
                    </header>
                    <TemplatePreview template={template} />
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </RuleDialog>
  );
}
