// src/components/rules/RuleExportDialog.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '../ui/button';
import { RiDownloadLine } from '@remixicon/react';
import RuleDialog from './RuleDialog.jsx';
import { useInspectr } from '../../context/InspectrContext.jsx';

export default function RuleExportDialog({ open, rule, onClose }) {
  const { client, setToast } = useInspectr();
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  const ruleName = useMemo(() => rule?.name || 'All rules', [rule]);

  useEffect(() => {
    if (open) setError('');
  }, [open, rule?.id]);

  const handleDownload = async () => {
    if (!client?.rules?.export) return;
    setDownloading(true);
    setError('');
    try {
      const { blob, filename } = await client.rules.export({ id: rule?.id });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'rules.yaml';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setToast?.({ type: 'success', message: `Downloaded ${filename || 'rules.yaml'}` });
      onClose?.();
    } catch (err) {
      console.error('Export download failed', err);
      setError(err?.message || 'Failed to export rules');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <RuleDialog
      open={open}
      title="Export rules"
      description="Download a YAML file to back up or share your rules."
      closeLabel="Close export dialog"
      onClose={onClose}
      size="compact"
      busy={downloading}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={downloading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleDownload}
            disabled={downloading || !client?.rules?.export}
          >
            <RiDownloadLine />
            {downloading ? 'Preparing…' : 'Download rules.yaml'}
          </Button>
        </>
      }
    >
      {error && (
        <p className="rules-validation" role="alert">
          {error}
        </p>
      )}
      <dl className="rule-dialog-summary">
        <div>
          <dt>Export scope</dt>
          <dd>{ruleName}</dd>
        </div>
        <div>
          <dt>Format</dt>
          <dd>YAML</dd>
        </div>
      </dl>
    </RuleDialog>
  );
}
