// src/components/operations/DialogImportOperations.jsx
import React, { useState } from 'react';
import { useInspectr } from '../../context/InspectrContext';
import ConfigurationDialog from '../ui/configuration-dialog.jsx';
import { Button } from '../ui/button.jsx';

export default function DialogImportOperations({ open, onClose }) {
  const { client, setToast } = useInspectr();
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);

  const handleImport = async () => {
    if (!file) return;
    setImporting(true);
    try {
      await client.operations.importOperations(file);
      setToast({ message: 'Import completed', type: 'success' });
      if (onClose) onClose();
    } catch (err) {
      console.error('Import failed', err);
      setToast({ message: 'Import failed', subMessage: err.message, type: 'error' });
    } finally {
      setImporting(false);
    }
  };

  return (
    <ConfigurationDialog
      open={open}
      title="Import Operations"
      closeLabel="Close import dialog"
      onClose={onClose}
      size="compact"
      busy={importing}
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={importing}>
            Cancel
          </Button>
          <Button type="button" size="sm" onClick={handleImport} disabled={!file || importing}>
            {importing ? 'Importing…' : 'Import'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <input
          type="file"
          accept=".json"
          onChange={(e) => setFile(e.target.files[0])}
          className="block w-full text-ui text-foreground file:mr-3 file:rounded-md file:border file:border-input file:bg-background file:px-2 file:py-1 file:text-caption file:text-foreground hover:file:bg-muted"
        />
      </div>
    </ConfigurationDialog>
  );
}
