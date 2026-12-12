// src/components/rules/OperationTagsPanel.jsx
import React, { useEffect, useState } from 'react';
import { useInspectr } from '../../context/InspectrContext';
import DialogDeleteConfirm from '../DialogDeleteConfirm.jsx';
import TagPill from '../TagPill.jsx';
import { Button } from '../ui/button';
import { RiRestartLine, RiDeleteBinLine } from '@remixicon/react';
import '../../styles/rules.css';

export default function OperationTagsPanel({ onTagsUpdate }) {
  const { client, setToast } = useInspectr();
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isRefreshing, setRefreshing] = useState(false);

  const [pendingTag, setPendingTag] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const hasClient = Boolean(client?.operations);

  const applyTags = (list) => {
    setTags(list);
    onTagsUpdate?.(list);
  };

  const loadTags = async () => {
    if (!hasClient) return;
    try {
      setLoading(true);
      setError('');
      const res = await client.operations.listTags();
      const list = Array.isArray(res?.tags) ? res.tags : [];
      list.sort((a, b) => a.localeCompare(b));
      applyTags(list);
    } catch (err) {
      console.error('Failed to load tags', err);
      setError(err?.message || 'Failed to load tags');
    } finally {
      setLoading(false);
    }
  };

  const refreshTags = async () => {
    if (!hasClient) return;
    try {
      setRefreshing(true);
      setError('');
      const res = await client.operations.listTags();
      const list = Array.isArray(res?.tags) ? res.tags : [];
      list.sort((a, b) => a.localeCompare(b));
      applyTags(list);
    } catch (err) {
      console.error('Failed to refresh tags', err);
      setError(err?.message || 'Failed to refresh tags');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!hasClient) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const res = await client.operations.listTags();
        if (cancelled) return;
        const list = Array.isArray(res?.tags) ? res.tags : [];
        list.sort((a, b) => a.localeCompare(b));
        applyTags(list);
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to load tags', err);
        setError(err?.message || 'Failed to load tags');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hasClient, client]);

  const handleRequestDelete = (tag) => {
    setPendingTag(tag);
    setDeleteError('');
  };

  const handleCancelDelete = () => {
    setPendingTag(null);
    setDeleteError('');
  };

  const handleConfirmDelete = async () => {
    if (!pendingTag || !client?.operations) return;
    try {
      setIsDeleting(true);
      setDeleteError('');
      const result = await client.operations.bulkDeleteTag({ tag: pendingTag, dryRun: false });
      setToast?.({
        type: 'success',
        message: `Tag \"${pendingTag}\" removed from matching operations`
      });
      setPendingTag(null);
      refreshTags();
    } catch (err) {
      console.error('Bulk delete tag failed', err);
      setDeleteError(err?.message || 'Failed to delete tag');
      setToast?.({ type: 'error', message: err?.message || 'Failed to delete tag' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className="rules-panel" aria-label="Operation tags">
      <header className="rules-panel-header">
        <div className="rules-heading">
          <div className="rules-title">
            <h2>Operation tags</h2>
          </div>
          <p>Manage tags across captured operations.</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Refresh tags"
          title="Refresh tags"
          onClick={refreshTags}
          disabled={isRefreshing || loading}
        >
          <RiRestartLine />
        </Button>
      </header>
      {error && (
        <p className="rules-state rules-error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p className="rules-state" role="status">
          Loading tags…
        </p>
      ) : tags.length === 0 ? (
        <p className="rules-state">No tags found.</p>
      ) : (
        <ul className="rules-tags-list">
          {tags.map((tag) => (
            <li key={tag}>
              <div>
                <TagPill tag={tag} />
              </div>
              <Button
                type="button"
                variant="destructiveOutline"
                size="icon-sm"
                aria-label={`Remove tag "${tag}" from operations`}
                title={`Remove tag "${tag}" from operations`}
                onClick={() => handleRequestDelete(tag)}
              >
                <RiDeleteBinLine />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <DialogDeleteConfirm
        open={Boolean(pendingTag)}
        isDeleting={isDeleting}
        error={deleteError}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        title="Remove tag from operations?"
        description={
          pendingTag ? (
            <>
              This will remove the tag <span className="font-semibold">{pendingTag}</span> from all
              matching operations. This action cannot be undone.
            </>
          ) : (
            ''
          )
        }
        confirmLabel="Delete Tag"
      />
    </section>
  );
}
