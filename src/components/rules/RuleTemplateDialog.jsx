// src/components/rules/RuleTemplateDialog.jsx
import React, { useId } from 'react';
import RuleDialog from './RuleDialog.jsx';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';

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
                {filteredTemplates.map((template) => (
                  <article key={template.id} className="rule-template-item">
                    <div>
                      <h4>{template.name}</h4>
                      {template.description && <p>{template.description}</p>}
                      <dl>
                        <div>
                          <dt>Event</dt>
                          <dd>{template.event}</dd>
                        </div>
                        <div>
                          <dt>Actions</dt>
                          <dd>{template.actions?.length || 0}</dd>
                        </div>
                      </dl>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onSelect(template)}
                    >
                      Use template
                    </Button>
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
