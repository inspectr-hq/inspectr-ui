import React from 'react';
import { RiTableLine, RiListSettingsLine, RiMessage3Line } from '@remixicon/react';
import ExecutionMessages from './ExecutionMessages.jsx';
import { Card } from '../ui/card.jsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs.jsx';
import { ResultTable } from './AnalyticsWorkspace.jsx';
import PreviewStatusBadge from './PreviewStatusBadge.jsx';
import FieldTypeBadge from './FieldTypeBadge.jsx';

export default function DatasetQueryPane({ preview, fields, execution, tab, onTabChange }) {
  const status = execution?.status || 'idle';
  const schema = preview?.fields || fields || [];
  return (
    <Card className="space-y-4" aria-label="Query output">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Query output</h2>
          <p className="text-sm text-muted-foreground">
            Inspect the latest preview and its output schema.
          </p>
        </div>
        <PreviewStatusBadge status={status} stale={!!execution?.stale} />
      </div>
      <Tabs value={tab} onValueChange={onTabChange}>
        <TabsList aria-label="Query output views">
          <TabsTrigger value="results">
            <RiTableLine className="mr-1.5 inline size-4" aria-hidden="true" />
            Results
          </TabsTrigger>
          <TabsTrigger value="schema">
            <RiListSettingsLine className="mr-1.5 inline size-4" aria-hidden="true" />
            Schema
          </TabsTrigger>
          <TabsTrigger value="messages">
            <RiMessage3Line className="mr-1.5 inline size-4" aria-hidden="true" />
            Messages
          </TabsTrigger>
        </TabsList>
        <TabsContent value="results" hidden={tab !== 'results'} className="space-y-3">
          {preview ? (
            <>
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground" role="status">
                <span>{preview.rows?.length || 0} rows shown</span>
                {preview.truncated && <span>Preview limited</span>}
                {execution?.elapsedMs != null && <span>{execution.elapsedMs} ms elapsed</span>}
              </div>
              <ResultTable result={preview} />
            </>
          ) : (
            <p className="rounded-lg border border-dashed border-border bg-muted/30 p-5 text-sm text-muted-foreground">
              {execution?.stale
                ? 'The query or inputs changed. Run the preview again to see updated results.'
                : 'Run a preview to display result rows here.'}
            </p>
          )}
        </TabsContent>
        <TabsContent value="schema" hidden={tab !== 'schema'} className="space-y-3">
          {schema.length ? (
            <div className="overflow-auto rounded-md border border-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/60">
                  <tr>
                    {['Field', 'Type', 'Unit', 'Nullable'].map((label) => (
                      <th key={label} className="px-3 py-2 font-medium">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {schema.map((field) => (
                    <tr key={field.name} className="border-t border-border">
                      <td className="px-3 py-2 font-medium">{field.name}</td>
                      <td className="px-3 py-2">
                        <FieldTypeBadge type={field.type} />
                      </td>
                      <td className="px-3 py-2">{field.unit || 'None'}</td>
                      <td className="px-3 py-2">
                        {field.nullable == null ? 'Unknown' : field.nullable ? 'Yes' : 'No'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border bg-muted/30 p-5 text-sm text-muted-foreground">
              Run a preview to infer the output schema.
            </p>
          )}
        </TabsContent>
        <TabsContent value="messages" hidden={tab !== 'messages'} className="space-y-3">
          <ExecutionMessages execution={execution} status={status} />
        </TabsContent>
      </Tabs>
    </Card>
  );
}
