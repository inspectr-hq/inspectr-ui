import React from 'react';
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

export default function AnalyticsWorkflowGuide({ onNavigate }) {
  return (
    <main className={analyticsPageClass}>
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Monthly API usage</h1>
        <p className="text-sm text-muted-foreground">
          Follow the resources from a reusable query to a historical dashboard.
        </p>
      </header>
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
