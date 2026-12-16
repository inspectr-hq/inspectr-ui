import React, { useMemo, useState } from 'react';
import InspectrContext from '../src/context/InspectrContext.jsx';
import RuleImportDialog from '../src/components/rules/RuleImportDialog.jsx';
import RuleExportDialog from '../src/components/rules/RuleExportDialog.jsx';
import RuleTemplateDialog from '../src/components/rules/RuleTemplateDialog.jsx';
import RuleApplyHistoryDialog from '../src/components/rules/RuleApplyHistoryDialog.jsx';
import { Button } from '../src/components/ui/button';
import { mockRules, mockRuleTemplates, mockRuleTemplateGroups } from './rulesMocks.js';
import { largeRuleTemplateGroups } from './fixtures/ruleTemplateCatalog.js';

const groups = [
  ...mockRuleTemplateGroups.map((group) => ({
    ...group,
    items: mockRuleTemplates.filter((template) => template.group_type === group.id)
  })),
  {
    id: 'traffic',
    label: 'Traffic monitoring',
    description: 'Identify requests that need attention.',
    items: [
      {
        ...mockRuleTemplates[0],
        id: 'slow-requests',
        name: 'Flag slow responses',
        description: 'Tag API responses that exceed your latency threshold.',
        event: 'operation.received'
      }
    ]
  }
];
const matches = [
  {
    id: 'payment-1',
    method: 'POST',
    path: '/api/payments',
    status: 201,
    time: '2026-01-15T10:42:05.000Z'
  },
  {
    id: 'payment-2',
    method: 'POST',
    path: '/api/payments?retry=1',
    status: 200,
    time: '2026-01-15T10:43:10.000Z'
  }
];
const workflowGroups = [
  {
    id: 'workflows',
    label: 'Automation workflows',
    description: 'Examples with several conditions and different actions.',
    items: mockRules
  }
];
const previewData = {
  processed: 120,
  matched_operations: 2,
  updated_operations: 0,
  duration_ms: 84,
  matches
};
const delay = () => new Promise((resolve) => setTimeout(resolve, 120));
function Scenario({ kind = 'templates', mode = 'default' }) {
  const [open, setOpen] = useState(true);
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState(
    mode === 'no-matches' ? { processed: 120, matched: 0, updated: 0 } : previewData
  );
  const [previewType, setPreviewType] = useState(mode === 'applied' ? 'apply' : 'preview');
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState(
    mode === 'error' ? 'History service unavailable. Try again.' : ''
  );
  const client = useMemo(
    () => ({
      rules: {
        importRules: async () => {
          await delay();
          if (mode === 'import-error')
            throw new Error('The YAML file does not contain a valid rule.');
          return { rule: mockRules[0] };
        },
        export: async () => {
          await delay();
          if (mode === 'export-error') throw new Error('Could not prepare the export. Try again.');
          return {
            blob: new Blob(['name: Exported payment rule\nevent: operation.received\n'], {
              type: 'application/yaml'
            }),
            filename: 'payment-rule.yaml'
          };
        }
      }
    }),
    [mode]
  );
  const run = async (apply) => {
    (apply ? setApplying : setLoading)(true);
    setError('');
    await delay();
    setPreview({ ...previewData, updated_operations: apply ? 2 : 0 });
    setPreviewType(apply ? 'apply' : 'preview');
    (apply ? setApplying : setLoading)(false);
  };
  const close = () => setOpen(false);
  return (
    <InspectrContext.Provider value={{ client, setToast: (toast) => setNotice(toast.message) }}>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        Open {kind} dialog
      </Button>
      {notice && <p role="status">{notice}</p>}
      {kind === 'templates' && (
        <RuleTemplateDialog
          open={open}
          groupedTemplates={
            mode === 'empty'
              ? []
              : mode === 'large-catalog'
                ? largeRuleTemplateGroups
                : mode === 'workflows'
                  ? workflowGroups
                  : groups
          }
          loading={mode === 'loading'}
          error={mode === 'template-error' ? 'Unable to load rule templates.' : ''}
          onClose={close}
          onRetry={() => setNotice('Retry requested')}
          onSelect={(template) => {
            setNotice(`Selected ${template.name}`);
            close();
          }}
        />
      )}
      {kind === 'import' && (
        <RuleImportDialog
          open={open}
          onCancel={close}
          onImport={(rule) => setNotice(`Imported ${rule.name}`)}
        />
      )}
      {kind === 'export' && <RuleExportDialog open={open} rule={mockRules[0]} onClose={close} />}
      {kind === 'history' && (
        <RuleApplyHistoryDialog
          open={open}
          rule={mockRules[0]}
          onClose={close}
          onPreview={() => run(false)}
          onApply={() => run(true)}
          loading={loading || mode === 'pending'}
          applying={applying}
          preview={preview}
          previewType={previewType}
          error={error}
          tagOptions={['env:production', 'source:webhook', 'priority:high']}
        />
      )}
    </InspectrContext.Provider>
  );
}
export default { title: 'Components/Rules/Dialogs', component: Scenario };
const Template = (args) => <Scenario {...args} />;
export const Templates = Template.bind({});
Templates.args = { kind: 'templates' };
export const TemplatesLargeCatalog = Template.bind({});
TemplatesLargeCatalog.args = { kind: 'templates', mode: 'large-catalog' };
TemplatesLargeCatalog.parameters = {
  docs: {
    description: {
      story:
        'Seven groups and 32 templates for reviewing long lists, group navigation, search, and selection. Search applies to the selected group and resets when changing groups.'
    }
  }
};
export const TemplatesWorkflowExamples = Template.bind({});
TemplatesWorkflowExamples.args = { kind: 'templates', mode: 'workflows' };
export const TemplatesLoading = Template.bind({});
TemplatesLoading.args = { kind: 'templates', mode: 'loading' };
export const TemplatesError = Template.bind({});
TemplatesError.args = { kind: 'templates', mode: 'template-error' };
export const TemplatesEmpty = Template.bind({});
TemplatesEmpty.args = { kind: 'templates', mode: 'empty' };
export const ImportYaml = Template.bind({});
ImportYaml.args = { kind: 'import' };
export const ImportError = Template.bind({});
ImportError.args = { kind: 'import', mode: 'import-error' };
export const ExportYaml = Template.bind({});
ExportYaml.args = { kind: 'export' };
export const ExportError = Template.bind({});
ExportError.args = { kind: 'export', mode: 'export-error' };
export const HistoryPreview = Template.bind({});
HistoryPreview.args = { kind: 'history' };
export const HistoryApplied = Template.bind({});
HistoryApplied.args = { kind: 'history', mode: 'applied' };
export const HistoryNoMatches = Template.bind({});
HistoryNoMatches.args = { kind: 'history', mode: 'no-matches' };
export const HistoryPending = Template.bind({});
HistoryPending.args = { kind: 'history', mode: 'pending' };
export const HistoryError = Template.bind({});
HistoryError.args = { kind: 'history', mode: 'error' };
