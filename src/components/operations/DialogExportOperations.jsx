// src/components/operations/DialogExportOperations.jsx
import React, { useEffect, useState } from 'react';
import { useInspectr } from '../../context/InspectrContext';
import useFeaturePreview from '../../hooks/useFeaturePreview.jsx';
import useInspectrStorage from '../../hooks/useInspectrStorage.jsx';
import ConfigurationDialog from '../ui/configuration-dialog.jsx';
import { Button } from '../ui/button.jsx';

export default function DialogExportOperations({ open, onClose }) {
  const { client, setToast } = useInspectr();
  const [format, setFormat] = useState('json');
  const [exporting, setExporting] = useState(false);
  const [timeOption, setTimeOption] = useState('preset');
  const [preset, setPreset] = useState('');
  const [since, setSince] = useState('');
  const [until, setUntil] = useState('');
  const [indentJson, setIndentJson] = useInspectrStorage('exportJsonIndent', 'false');
  const [openapiEnabled] = useFeaturePreview('feat_export_openapi');
  const [postmanEnabled] = useFeaturePreview('feat_export_postman');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!open) setErrorMessage('');
  }, [open]);

  const handleExport = async () => {
    setExporting(true);
    setErrorMessage('');
    try {
      const params = { format };
      if (format === 'json') {
        params.indent = indentJson === 'true';
      }
      if (timeOption === 'preset') {
        if (preset) params.preset = preset;
      } else {
        if (since) params.since = new Date(since).toISOString();
        if (until) params.until = new Date(until).toISOString();
      }
      const blob = await client.operations.export(params);
      const now = new Date();
      const pad = (num) => num.toString().padStart(2, '0');
      const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const extension = format === 'phar' ? 'phar' : 'json';
      const formatSuffix = format === 'json' ? '' : `_${format}`;
      a.download = `inspectr_operations_${timestamp}${formatSuffix}.${extension}`;
      a.click();
      URL.revokeObjectURL(url);
      if (onClose) onClose();
    } catch (err) {
      console.error('Export failed', err);
      const message = err?.message || 'Export failed';
      setErrorMessage(message);
      setToast({ message: 'Export failed', subMessage: message, type: 'error' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <ConfigurationDialog
      open={open}
      title="Export Operations"
      closeLabel="Close export dialog"
      onClose={onClose}
      size="medium"
      busy={exporting}
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={exporting}>
            Cancel
          </Button>
          <Button type="button" size="sm" onClick={handleExport} disabled={exporting}>
            {exporting ? 'Exporting…' : 'Export'}
          </Button>
        </>
      }
    >
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700">Time Range</label>
        <div className="mt-1 flex items-center space-x-4">
          <label className="inline-flex items-center">
            <input
              type="radio"
              name="timeOption"
              value="preset"
              checked={timeOption === 'preset'}
              onChange={() => setTimeOption('preset')}
              className="form-radio"
            />
            <span className="ml-2">Preset</span>
          </label>
          <label className="inline-flex items-center">
            <input
              type="radio"
              name="timeOption"
              value="custom"
              checked={timeOption === 'custom'}
              onChange={() => setTimeOption('custom')}
              className="form-radio"
            />
            <span className="ml-2">Custom</span>
          </label>
        </div>
        {timeOption === 'preset' && (
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value)}
            className="mt-2 block w-full rounded-md border-gray-300 shadow-xs sm:text-sm"
          >
            <option value="">-- Select preset --</option>
            <option value="1h">Last hour</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="start">Since start Inspectr</option>
            <option value="first">Since first operation</option>
          </select>
        )}
        {timeOption === 'custom' && (
          <div className="mt-2 space-y-2">
            <div>
              <label className="block text-sm">Since</label>
              <input
                type="datetime-local"
                value={since}
                onChange={(e) => setSince(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-sm">Until (optional)</label>
              <input
                type="datetime-local"
                value={until}
                onChange={(e) => setUntil(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-xs sm:text-sm"
              />
            </div>
          </div>
        )}
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700">Format</label>
        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-xs focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
        >
          <option value="json">JSON</option>
          {openapiEnabled && <option value="openapi">OpenAPI (preview)</option>}
          {postmanEnabled && <option value="postman">Postman (preview)</option>}
        </select>
      </div>
      {format === 'json' && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700">JSON formatting</label>
          <div className="mt-1 flex items-center space-x-4">
            <label className="inline-flex items-center">
              <input
                type="radio"
                name="jsonIndentOperations"
                value="false"
                checked={indentJson === 'false'}
                onChange={() => setIndentJson('false')}
                className="form-radio"
              />
              <span className="ml-2">Minified</span>
            </label>
            <label className="inline-flex items-center">
              <input
                type="radio"
                name="jsonIndentOperations"
                value="true"
                checked={indentJson === 'true'}
                onChange={() => setIndentJson('true')}
                className="form-radio"
              />
              <span className="ml-2">Pretty-printed</span>
            </label>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            Minified is the default but you can export as a pretty-printed JSON.
          </p>
        </div>
      )}
      {errorMessage && (
        <p className="mb-4 text-sm text-red-600" role="alert">
          {errorMessage}
        </p>
      )}
    </ConfigurationDialog>
  );
}
