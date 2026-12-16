// src/components/operations/DialogExportRecords.jsx
import React, { useEffect, useId, useState } from 'react';
import { useInspectr } from '../../context/InspectrContext';
import { useLiveQuery } from 'dexie-react-hooks';
import useFeaturePreview from '../../hooks/useFeaturePreview.jsx';
import useInspectrStorage from '../../hooks/useInspectrStorage.jsx';
import ConfigurationDialog from '../ui/configuration-dialog.jsx';
import { Button } from '../ui/button.jsx';
import { Field, FieldGroup, FieldLabel, FieldDescription } from '../ui/field.jsx';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem
} from '../ui/select.jsx';

export default function DialogExportRecords({
  open,
  onClose,
  onContinue,
  onCancelRecording,
  startTime
}) {
  const { client, setToast, eventDB } = useInspectr();
  const id = useId();
  const [format, setFormat] = useState('json');
  const [exporting, setExporting] = useState(false);
  const [indentJson, setIndentJson] = useInspectrStorage('exportJsonIndent', 'false');
  const [openapiEnabled] = useFeaturePreview('feat_export_openapi');
  const [postmanEnabled] = useFeaturePreview('feat_export_postman');
  const [errorMessage, setErrorMessage] = useState('');
  const recordCount = useLiveQuery(async () => {
    if (!startTime) return 0;
    return await eventDB.db.events.where('time').above(startTime).count();
  }, [eventDB, startTime]);

  useEffect(() => {
    if (!open) setErrorMessage('');
  }, [open]);

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    setErrorMessage('');
    try {
      const params = {
        since: startTime,
        format
      };
      if (format === 'json') {
        params.indent = indentJson === 'true';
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
      title="Export recording"
      description="Export operations captured during this recording."
      closeLabel="Close recording export dialog"
      onClose={onClose}
      size="medium"
      busy={exporting}
      dismissible={!exporting}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onContinue}
            disabled={exporting}
          >
            Continue recording
          </Button>
          <Button
            type="button"
            variant="destructiveOutline"
            size="sm"
            onClick={onCancelRecording}
            disabled={exporting}
          >
            Cancel recording
          </Button>
          <Button type="button" size="sm" onClick={handleExport} disabled={exporting}>
            {exporting ? 'Exporting…' : 'Export'}
          </Button>
        </>
      }
    >
      <FieldGroup>
        <p role="status" className="text-ui text-muted-foreground">
          {recordCount ?? '…'} {recordCount === 1 ? 'operation' : 'operations'} recorded since{' '}
          {new Date(startTime).toLocaleString()}
        </p>
        <Field>
          <FieldLabel htmlFor={`${id}-format`}>Format</FieldLabel>
          <Select value={format} onValueChange={setFormat} disabled={exporting}>
            <SelectTrigger id={`${id}-format`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="json">JSON</SelectItem>
                {openapiEnabled && <SelectItem value="openapi">OpenAPI (preview)</SelectItem>}
                {postmanEnabled && <SelectItem value="postman">Postman (preview)</SelectItem>}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        {format === 'json' && (
          <fieldset
            disabled={exporting}
            className="min-w-0"
            aria-describedby={`${id}-formatting-help`}
          >
            <legend className="mb-2 text-ui font-medium text-foreground">JSON formatting</legend>
            <div className="flex flex-wrap gap-4 text-ui text-foreground">
              <label className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  name={`${id}-jsonIndent`}
                  value="false"
                  checked={indentJson === 'false'}
                  onChange={() => setIndentJson('false')}
                  className="accent-primary"
                />
                Minified
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  name={`${id}-jsonIndent`}
                  value="true"
                  checked={indentJson === 'true'}
                  onChange={() => setIndentJson('true')}
                  className="accent-primary"
                />
                Pretty-printed
              </label>
            </div>
            <FieldDescription id={`${id}-formatting-help`} className="mt-2">
              Minified produces a smaller file. Pretty-printed adds indentation for readability.
            </FieldDescription>
          </fieldset>
        )}
        {errorMessage && (
          <p className="text-ui text-destructive" role="alert">
            {errorMessage}
          </p>
        )}
      </FieldGroup>
    </ConfigurationDialog>
  );
}
