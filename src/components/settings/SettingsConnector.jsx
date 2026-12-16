import React, { useCallback, useEffect, useState } from 'react';
import { RiAddLine, RiRestartLine, RiDeleteBinLine, RiPencilLine } from '@remixicon/react';
import { useInspectr } from '../../context/InspectrContext';
import DialogConnectorForm from './DialogConnectorForm.jsx';
import DialogDeleteConfirm from '../DialogDeleteConfirm.jsx';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Switch } from '../ui/switch';
import { DetailSection } from '../ui/inspection-details';
import { SettingsSection, SettingsRows, SettingRow, SettingsUrl } from './SettingsSection.jsx';

const CONNECTOR_STATUS_META = {
  pending: {
    label: 'Pending',
    variant: 'warning',
    description: 'Inspectr is discovering connector metadata.'
  },
  ready: {
    label: 'Ready',
    variant: 'success',
    description: 'The connector is healthy and routable.'
  },
  disabled: {
    label: 'Disabled',
    variant: 'secondary',
    description: 'This connector will not receive traffic.'
  },
  disconnected: {
    label: 'Disconnected',
    variant: 'destructive',
    description: 'The connector is unreachable and will be retried with backoff.'
  },
  unknown: {
    label: 'Unknown',
    variant: 'secondary',
    description: 'The connector status is unknown.'
  }
};
const getConnectorStatus = (connector) => {
  const explicitStatus = connector?.status || connector?.record?.status;
  if (explicitStatus) return String(explicitStatus).toLowerCase();

  if (connector?.record?.enabled === false) return 'disabled';
  if (connector?.ready === true) return 'ready';
  if (connector?.ready === false) return 'disconnected';
  return 'pending';
};

const getStatusMeta = (status) => CONNECTOR_STATUS_META[status] || CONNECTOR_STATUS_META.unknown;

const normalizeConnectors = (payload) => {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.connectors)) return payload.connectors;
  return [];
};

const formatDateTime = (value) => {
  if (!value) return 'Not reported';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};
function ConnectorMeta({ connector }) {
  const record = connector.record || {};
  const info = connector.info || {};
  const status = getStatusMeta(getConnectorStatus(connector));
  return (
    <div className="settings-connector-details">
      <DetailSection title="Connector Details" headingLevel={4} defaultOpen>
        <SettingsRows>
          <SettingRow label="Status" description={status.description}>
            <Badge variant={status.variant}>{status.label}</Badge>
          </SettingRow>
          <SettingRow label="Source">{record.source || 'Not reported'}</SettingRow>
          <SettingRow label="Created">{formatDateTime(record.created_at)}</SettingRow>
          <SettingRow label="Updated">{formatDateTime(record.updated_at)}</SettingRow>
          <SettingRow label="Last sync">{formatDateTime(connector.last_sync)}</SettingRow>
          {connector.last_error && (
            <SettingRow label="Last error">
              <span className="settings-error">{connector.last_error}</span>
            </SettingRow>
          )}
        </SettingsRows>
        <h5>Headers</h5>
        {Object.keys(record.headers || {}).length ? (
          <SettingsRows>
            {Object.entries(record.headers).map(([key, value]) => (
              <SettingRow key={key} label={key}>
                <code>{String(value ?? '')}</code>
              </SettingRow>
            ))}
          </SettingsRows>
        ) : (
          <p className="settings-state">No headers configured.</p>
        )}
      </DetailSection>
      <DetailSection title="Service Info" headingLevel={4} defaultOpen={false}>
        {Object.keys(info).length ? (
          <SettingsRows>
            {[
              ['Name', info.name],
              ['Version', info.version],
              ['Protocol version', info.protocol_version],
              ['Maintainer', info.maintainer],
              ['Description', info.description],
              [
                'Supported events',
                Array.isArray(info.supported_events) ? info.supported_events.join(', ') : ''
              ],
              [
                'Supported models',
                Array.isArray(info.supported_models)
                  ? info.supported_models
                      .map(
                        (model) =>
                          `${model?.kind || '-'} ${model?.version ? `(${model.version})` : ''}`
                      )
                      .join(', ')
                  : ''
              ]
            ].map(([label, value]) => (
              <SettingRow key={label} label={label}>
                {value ?? 'Not reported'}
              </SettingRow>
            ))}
          </SettingsRows>
        ) : (
          <p className="settings-state">No metadata available.</p>
        )}
      </DetailSection>
      <DetailSection title="Actions" headingLevel={4} defaultOpen={false}>
        {Array.isArray(connector.actions) && connector.actions.length ? (
          <div className="settings-connector-actions">
            {connector.actions.map((action, index) => (
              <article key={action.type || index}>
                <header>
                  <h5>{action.label || action.type || 'Action'}</h5>
                  <Badge variant="secondary">{action.type}</Badge>
                </header>
                <p>{action.description || 'No description provided.'}</p>
                {action.params?.length > 0 && (
                  <table aria-label={`${action.label || action.type} parameters`}>
                    <thead>
                      <tr>
                        <th>Parameter</th>
                        <th>Type</th>
                        <th>Required</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {action.params.map((param, index) => (
                        <tr key={param.name || index}>
                          <td>
                            <code>{param.name}</code>
                          </td>
                          <td>{param.type || '-'}</td>
                          <td>{param.required ? 'Yes' : 'No'}</td>
                          <td>{param.description || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="settings-state">No actions exposed.</p>
        )}
      </DetailSection>
    </div>
  );
}

export default function SettingsConnector() {
  const { client, setToast } = useInspectr();
  const [connectors, setConnectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [activeRecord, setActiveRecord] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [connectorPendingDelete, setConnectorPendingDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const fetchConnectors = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const payload = await client.connectors.list();
      const normalized = normalizeConnectors(payload);
      setConnectors(normalized);
      setExpandedId((prev) => {
        if (!prev) return prev;
        return normalized.some((entry) => entry?.record?.id === prev) ? prev : null;
      });
    } catch (err) {
      console.error('Connectors load error', err);
      setError(err?.message || 'Failed to load connectors');
      setConnectors([]);
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    fetchConnectors();
  }, [fetchConnectors]);

  const handleCreate = () => {
    setModalMode('create');
    setActiveRecord(null);
    setModalOpen(true);
  };

  const handleEdit = (connector) => {
    setModalMode('edit');
    setActiveRecord(connector?.record || null);
    setModalOpen(true);
  };

  const handleRequestDelete = (connector) => {
    const record = connector?.record;
    if (!record?.id) return;
    setConnectorPendingDelete(record);
    setDeleteError('');
  };

  const handleConfirmDelete = async () => {
    if (!connectorPendingDelete?.id) return;
    setIsDeleting(true);
    setDeleteError('');
    setUpdatingId(connectorPendingDelete.id);
    try {
      await client.connectors.delete(connectorPendingDelete.id);
      setToast?.({ message: 'Connector deleted', type: 'success' });
      if (expandedId === connectorPendingDelete.id) {
        setExpandedId(null);
      }
      setConnectorPendingDelete(null);
      await fetchConnectors();
    } catch (err) {
      console.error('Connector delete error', err);
      setToast?.({ type: 'error', message: err?.message || 'Failed to delete connector' });
      setDeleteError(err?.message || 'Failed to delete connector');
    } finally {
      setIsDeleting(false);
      setUpdatingId(null);
    }
  };

  const handleCancelDelete = () => {
    if (isDeleting) return;
    setConnectorPendingDelete(null);
    setDeleteError('');
  };

  const handleSubmit = async (payload) => {
    if (modalMode === 'edit' && activeRecord?.id) {
      const result = await client.connectors.update(activeRecord.id, payload);
      setToast?.({ message: 'Connector updated', type: 'success' });
      await fetchConnectors();
      return result;
    }
    const created = await client.connectors.create(payload);
    setToast?.({ message: 'Connector created', type: 'success' });
    await fetchConnectors();
    return created;
  };

  const handleToggleEnabled = async (connector) => {
    const record = connector?.record;
    if (!record?.id) return;
    setUpdatingId(record.id);
    try {
      const body = {
        name: record.name,
        server_url: record.server_url,
        description: record.description,
        enabled: !record.enabled,
        headers: record.headers || {}
      };
      await client.connectors.update(record.id, body);
      setToast?.({
        message: `Connector ${record.enabled ? 'disabled' : 'enabled'}`,
        type: 'success'
      });
      await fetchConnectors();
    } catch (err) {
      console.error('Connector toggle error', err);
      setToast?.({
        type: 'error',
        message: err?.message || 'Failed to update connector status'
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const busy = Boolean(updatingId);
  return (
    <>
      <SettingsSection
        title="Connectors (Preview)"
        description="Forward Inspectr events to outbound services."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Refresh connectors"
              title="Refresh connectors"
              onClick={fetchConnectors}
              disabled={loading || busy}
            >
              <RiRestartLine />
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleCreate}
              disabled={!client?.connectors?.create || busy}
            >
              <RiAddLine />
              Create connector
            </Button>
          </>
        }
      >
        {loading && (
          <p role="status" className="settings-state">
            Loading connectors…
          </p>
        )}
        {!loading && error && (
          <div className="settings-state">
            <p role="alert" className="settings-error">
              {error}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={fetchConnectors}>
              Retry
            </Button>
          </div>
        )}
        {!loading && !error && !connectors.length && (
          <p className="settings-state">
            No connectors yet. Create one to start forwarding events.
          </p>
        )}
        {!error && connectors.length > 0 && (
          <div className="settings-connectors">
            {connectors.map((connector, index) => {
              const record = connector.record || {};
              const id = record.id || record.name || `connector-${index}`;
              const status = getStatusMeta(getConnectorStatus(connector));
              const expanded = expandedId === id;
              return (
                <article
                  key={id}
                  aria-label={record.name || 'Unnamed connector'}
                  className="settings-connector"
                >
                  <header>
                    <div>
                      <h3>{record.name || 'Unnamed connector'}</h3>
                      <p>{record.description || 'No description provided.'}</p>
                    </div>
                    <div className="settings-actions">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-expanded={expanded}
                        aria-controls={`connector-details-${id}`}
                        onClick={() => setExpandedId(expanded ? null : id)}
                        disabled={busy}
                      >
                        Details
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(connector)}
                        disabled={busy || !client?.connectors?.update}
                      >
                        <RiPencilLine />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="destructiveOutline"
                        size="icon-sm"
                        aria-label="Delete connector"
                        title="Delete connector"
                        onClick={() => handleRequestDelete(connector)}
                        disabled={busy || !record.id || !client?.connectors?.delete}
                      >
                        <RiDeleteBinLine />
                      </Button>
                    </div>
                  </header>
                  <div className="settings-connector-url">
                    <SettingsUrl
                      value={record.server_url}
                      label={`${record.name || 'connector'} URL`}
                    />
                    {connector.last_sync && (
                      <time>Last sync: {formatDateTime(connector.last_sync)}</time>
                    )}
                  </div>
                  <div className="settings-connector-state">
                    <span>Connection</span>
                    <Badge variant={status.variant}>{status.label}</Badge>
                    <div className="settings-toggle">
                      <Switch
                        aria-label={`Toggle ${record.name || 'connector'}`}
                        checked={Boolean(record.enabled)}
                        onCheckedChange={() => handleToggleEnabled(connector)}
                        disabled={busy || loading || !client?.connectors?.update || !record.id}
                      />
                      <span>{record.enabled ? 'Enabled' : 'Disabled'}</span>
                    </div>
                  </div>
                  {getConnectorStatus(connector) !== 'ready' && connector.last_error && (
                    <p className="settings-notice">Connection warning: {connector.last_error}</p>
                  )}
                  {expanded && (
                    <div id={`connector-details-${id}`}>
                      <ConnectorMeta connector={connector} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </SettingsSection>
      <DialogDeleteConfirm
        open={Boolean(connectorPendingDelete)}
        rule={connectorPendingDelete}
        title="Delete connector?"
        description={
          <>
            This will permanently remove{' '}
            {connectorPendingDelete?.name || connectorPendingDelete?.id || 'this connector'} and its
            configuration.
          </>
        }
        confirmLabel="Delete Connector"
        isDeleting={isDeleting}
        error={deleteError}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />
      <DialogConnectorForm
        open={modalOpen}
        mode={modalMode}
        initialData={activeRecord || undefined}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
      />
    </>
  );
}
