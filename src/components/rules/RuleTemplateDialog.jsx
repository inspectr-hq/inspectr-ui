// src/components/rules/RuleTemplateDialog.jsx
import React, { useId } from 'react';
import RuleDialog from './RuleDialog.jsx';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import {
  RiArrowDownLine,
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiFilter3Line,
  RiPlayCircleLine
} from '@remixicon/react';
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

function TemplateCard({ template, titleId, onSelect }) {
  const [expanded, setExpanded] = React.useState(false);
  const detailsId = `${titleId}-details`;
  return (
    <article className="rule-template-item" aria-labelledby={titleId}>
      <header>
        <div>
          <h4 id={titleId}>{template.name}</h4>
          {template.description && <p>{template.description}</p>}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => onSelect(template)}>
          Use template
        </Button>
      </header>
      <div className="rule-template-summary">
        <dl aria-label="Template summary">
          <div>
            <dt>Event:</dt>
            <dd>
              <code>{template.event || 'Not configured'}</code>
            </dd>
          </div>
          <div>
            <dt>Actions:</dt>
            <dd>{template.actions?.length || 0}</dd>
          </div>
        </dl>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-expanded={expanded}
          aria-controls={detailsId}
          onClick={() => setExpanded((previous) => !previous)}
        >
          {expanded ? 'Hide details' : 'Show details'}
          {expanded ? (
            <RiArrowUpSLine data-icon="inline-end" />
          ) : (
            <RiArrowDownSLine data-icon="inline-end" />
          )}
        </Button>
      </div>
      <div
        id={detailsId}
        role="region"
        aria-label={`Rule details: ${template.name}`}
        hidden={!expanded}
      >
        <TemplatePreview template={template} />
      </div>
    </article>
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
  const listRef = React.useRef(null);

  React.useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [selectedGroupId, searchTerm]);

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
      contentClassName="rule-template-dialog-content"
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
            <div
              ref={listRef}
              className="rule-template-scroll"
              role="region"
              aria-label="Template list"
              tabIndex={0}
            >
              {!selectedGroup ? (
                <p className="rule-dialog-state">Select a group to view its templates.</p>
              ) : !filteredTemplates.length ? (
                <p className="rule-dialog-state" role="status">
                  No templates match your search in this group.
                </p>
              ) : (
                <div className="rule-template-list">
                  {filteredTemplates.map((template, index) => (
                    <TemplateCard
                      key={template.id}
                      template={template}
                      titleId={`${id}-template-${index}`}
                      onSelect={onSelect}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </RuleDialog>
  );
}
