import React, { useRef, useState } from 'react';
import { createMonthlyUsageExample, newMonthlyUsageExample } from './monthlyUsageExample.js';
import { Button } from '../ui/button.jsx';
import { analyticsPageClass } from './AnalyticsWorkspace.jsx';

const steps = [
  {
    title: 'Define a dataset',
    section: 'datasets',
    description:
      'Choose a statistics source or write a query. Set parameters and run a preview before saving.',
    action: 'Open datasets'
  },
  {
    title: 'Compare periods in a pipeline',
    section: 'pipelines',
    description:
      'Add current and previous dataset steps, join them in SQL, and publish the comparison.',
    action: 'Open pipelines'
  },
  {
    title: 'Inspect the snapshot',
    section: 'snapshots',
    description:
      'Run the saved pipeline, then open its published snapshot to inspect the fixed results.',
    action: 'Open snapshots'
  },
  {
    title: 'Build the dashboard',
    section: 'dashboards',
    description:
      'Bind a tile to the live dataset and another to the snapshot. Set required dataset parameters in the tile settings.',
    action: 'Open dashboards'
  }
];

export default function AnalyticsWorkflowGuide({ onNavigate, client }) {
  const progressRef = useRef(null);
  const [progress, setProgress] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const createExample = async () => {
    if (busy) return;
    if (!progressRef.current || progressRef.current.dashboardId)
      progressRef.current = newMonthlyUsageExample();
    setProgress(progressRef.current);
    setBusy(true);
    setError('');
    try {
      await createMonthlyUsageExample(client, progressRef.current, (next) => {
        progressRef.current = next;
        setProgress(next);
      });
    } catch (failure) {
      setError(failure.message || 'Example creation failed.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className={analyticsPageClass}>
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Monthly API usage</h1>
        <p className="text-sm text-muted-foreground">
          Follow the resources from a reusable query to a historical dashboard.
        </p>
      </header>
      <section className="space-y-3 rounded-lg border border-border bg-card p-4">
        <h2 className="font-semibold">Create a working example</h2>
        <p className="text-sm text-muted-foreground">
          Create a monthly endpoint dataset, a pipeline, a snapshot with current and previous month
          tables and a comparison, and a dashboard with live and frozen results. This saves
          resources in your Inspectr instance.
        </p>
        <Button
          onClick={createExample}
          disabled={busy || !client?.analytics || !client?.dashboards}
        >
          {busy
            ? 'Creating example…'
            : error
              ? 'Resume example creation'
              : progress?.dashboardId
                ? 'Create another example'
                : 'Create example'}
        </Button>
        {progress && (
          <ul className="space-y-1 text-sm" aria-label="Example resources">
            {[
              ['Dataset', 'datasets', progress.datasetId],
              ['Pipeline', 'pipelines', progress.pipelineId],
              ['Snapshot', 'snapshots', progress.snapshotId],
              ['Dashboard', 'dashboards', progress.dashboardId]
            ].map(
              ([label, section, id]) =>
                id && (
                  <li key={section}>
                    <Button variant="outline" size="sm" onClick={() => onNavigate(section, id)}>
                      Open {label.toLowerCase()}
                    </Button>
                  </li>
                )
            )}
          </ul>
        )}
        {progress?.dashboardId && <p role="status">Example created successfully.</p>}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error} Completed resources are kept. Resume to continue.
          </p>
        )}
      </section>
      <ol className="space-y-3">
        {steps.map((step, index) => (
          <li
            key={step.section}
            className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4"
          >
            <div className="space-y-1">
              <h2 className="font-semibold">
                {index + 1}. {step.title}
              </h2>
              <p className="text-sm text-muted-foreground">{step.description}</p>
            </div>
            <Button variant="outline" onClick={() => onNavigate(step.section)}>
              {step.action}
            </Button>
          </li>
        ))}
      </ol>
    </main>
  );
}
