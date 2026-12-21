import React, { useEffect, useState } from 'react';
import { RiListCheck2 } from '@remixicon/react';
import ConfigurationDialog from '../../ui/configuration-dialog.jsx';

export default function OperationDrillDown({ client, selection, onClose }) {
  const [operations, setOperations] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!selection) return undefined;
    const controller = new AbortController();
    setOperations(null);
    setError('');
    const load = async () => {
      try {
        if (!client?.operations?.listCompact) throw new Error('Operation browsing is unavailable.');
        const { field, value, window } = selection;
        const response = await client.operations.listCompact({
          [field]: value,
          since: window.from,
          until: window.to,
          tag: window.tag,
          limit: 50,
          sortField: 'timestamp',
          sortDirection: 'desc',
          signal: controller.signal
        });
        if (!controller.signal.aborted) setOperations(response.operations || []);
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure.message);
      }
    };
    void load();
    return () => controller.abort();
  }, [client, selection]);

  if (!selection) return null;
  return (
    <ConfigurationDialog
      open
      onClose={onClose}
      size="wide"
      headerIcon={<RiListCheck2 />}
      title={`Operations matching ${selection.value}`}
      description={`Captured operations for ${selection.field}.`}
    >
      {error && <p role="alert">{error}</p>}
      {!operations && !error && <p role="status">Loading operations…</p>}
      {operations?.length === 0 && <p>No matching captured operations.</p>}
      <ul className="dashboard-operation-list">
        {operations?.map((operation) => (
          <li key={operation.operation_id}>
            <a href={`#inspectr/${encodeURIComponent(operation.operation_id)}`}>
              {operation.method} {operation.path} · {operation.status}
            </a>
          </li>
        ))}
      </ul>
    </ConfigurationDialog>
  );
}
