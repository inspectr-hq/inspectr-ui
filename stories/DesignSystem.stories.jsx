import React, { useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  RiSearchLine,
  RiRefreshLine,
  RiDeleteBinLine,
  RiArrowRightLine,
  RiDownloadLine,
  RiFileCopyLine,
  RiPlayLine,
  RiLoader4Line,
  RiFilter3Line,
  RiArrowLeftSLine,
  RiArrowRightSLine
} from '@remixicon/react';
import { InspectrTheme } from '../src/components/ui/theme';
import { Button } from '../src/components/ui/button';
import { Input } from '../src/components/ui/input';
import { Badge } from '../src/components/ui/badge';
import { ProtocolBadge, StatusBadge, MethodLabel } from '../src/components/ui/operation-labels';
import { InspectionGroup, InspectionSection } from '../src/components/ui/inspection-section';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../src/components/ui/tabs';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem
} from '../src/components/ui/select';
import { Tooltip } from '../src/components/ToolTip';
import { defineMonacoThemes, INSPECTR_MONACO_FONT } from '../src/utils/monacoTheme';
import './design-system.css';

export default {
  title: 'Foundation/Design System',
  parameters: { layout: 'fullscreen' },
  argTypes: { theme: { control: 'select', options: ['light', 'dark', 'system'] } }
};

function IconButton({ label, children, ...props }) {
  return (
    <Tooltip asChild content={label}>
      <Button variant="outline" size="icon" aria-label={label} {...props}>
        {children}
      </Button>
    </Tooltip>
  );
}
function Section({ id, title, description, children }) {
  return (
    <section className="ds-section" id={id}>
      <div className="ds-section-intro">
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <div className="ds-specimens">{children}</div>
    </section>
  );
}
const swatches = [
  ['background', 'Canvas'],
  ['muted', 'Muted surface'],
  ['heading-surface', 'Heading band'],
  ['border', 'Divider'],
  ['foreground', 'Primary text'],
  ['muted-foreground', 'Secondary text'],
  ['primary', 'Action / focus'],
  ['selection', 'Selected row']
];
function Palette() {
  return (
    <div className="ds-swatches">
      {swatches.map(([role, label]) => (
        <div key={role}>
          <div className="ds-swatch" style={{ background: `var(--ui-${role})` }} />
          <strong>{label}</strong>
          <code>--ui-{role}</code>
        </div>
      ))}
    </div>
  );
}
function Controls() {
  const [endpoint, setEndpoint] = useState('https://api.inspectr.dev/v1/checkouts');
  const [method, setMethod] = useState('POST');
  const [pending, setPending] = useState(false);
  return (
    <div className="ds-stack">
      <div className="ds-row">
        <Button>
          <RiPlayLine aria-hidden="true" />
          Replay
        </Button>
        <Button variant="outline">
          <RiFileCopyLine aria-hidden="true" />
          Copy cURL
        </Button>
        <Button variant="secondary">Refresh</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="destructive">Delete all</Button>
      </div>
      <div className="ds-row">
        <IconButton label="Filter operations">
          <RiFilter3Line />
        </IconButton>
        <IconButton label="Sync operations">
          <RiRefreshLine />
        </IconButton>
        <IconButton label="Delete filtered operations">
          <RiDeleteBinLine />
        </IconButton>
        <IconButton label="Export as JSON">
          <RiDownloadLine />
        </IconButton>
        <Button disabled>Unavailable</Button>
        <Button
          aria-busy={pending}
          disabled={pending}
          onClick={() => {
            setPending(true);
            setTimeout(() => setPending(false), 900);
          }}
        >
          {pending ? (
            <RiLoader4Line className="ds-spin" aria-hidden="true" />
          ) : (
            <RiPlayLine aria-hidden="true" />
          )}
          {pending ? 'Replaying…' : 'Try pending state'}
        </Button>
      </div>
      <div className="ds-fields">
        <label>
          Endpoint
          <Input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} />
        </label>
        <label>
          Method
          <Select value={method} onValueChange={setMethod}>
            <SelectTrigger aria-label="Request method">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {['GET', 'POST', 'PATCH', 'DELETE'].map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </label>
      </div>
      <div className="ds-fields">
        <label>
          Invalid endpoint
          <Input
            aria-invalid="true"
            aria-describedby="endpoint-error"
            defaultValue="api.inspectr"
          />
          <span id="endpoint-error" className="ds-error">
            Enter a full URL, including https://.
          </span>
        </label>
        <label>
          Unavailable
          <Input disabled placeholder="Connect to Inspectr first" />
        </label>
      </div>
      <div className="ds-row ds-footer-controls">
        <span className="ds-caption">Compact footer</span>
        <Button size="icon-sm" variant="ghost" aria-label="Previous page" disabled>
          <RiArrowLeftSLine />
        </Button>
        <Button size="sm" variant="secondary" aria-current="page">
          1
        </Button>
        <Button size="sm" variant="ghost">
          2
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label="Next page">
          <RiArrowRightSLine />
        </Button>
      </div>
    </div>
  );
}
function Labels() {
  return (
    <div className="ds-stack">
      <div className="ds-row">
        {['api', 'webhook', 'mcp', 'tool', 'resource', 'prompt', 'sse', 'authentication'].map(
          (kind) => (
            <ProtocolBadge key={kind} kind={kind} />
          )
        )}
      </div>
      <div className="ds-row">
        {['GET', 'POST', 'PATCH', 'DELETE'].map((method) => (
          <MethodLabel method={method} key={method} />
        ))}
        {[101, 200, 201, 301, 404, 500, 'Unavailable'].map((status) => (
          <StatusBadge key={status} status={status} />
        ))}
        <Badge variant="secondary">env:staging</Badge>
      </div>
      <p className="ds-caption">
        Protocol, category and status keep distinct labels and icons. Blue selection stays separate
        from the badge surface.
      </p>
    </div>
  );
}
const payload = JSON.stringify(
  {
    order_id: 'ord_1042',
    status: 'created',
    customer: { id: 'cus_84', email: 'developer@example.test' },
    items: [{ sku: 'linen-shirt', quantity: 2 }],
    total: 128.5,
    currency: 'EUR'
  },
  null,
  2
);
function Inspection({ theme }) {
  const [copy, setCopy] = useState(false);
  return (
    <div className="ds-inspection">
      <div className="ds-operation-heading">
        <div>
          <MethodLabel method="POST" />
          <code>/v1/checkouts</code>
          <StatusBadge status={201} />
        </div>
        <span>184 ms</span>
      </div>
      <div className="ds-row ds-operation-meta">
        <a href="#inspection">https://api.inspectr.dev/v1/checkouts</a>
        <ProtocolBadge kind="api" />
        <ProtocolBadge kind="authentication" />
      </div>
      <Tabs defaultValue="request">
        <TabsList aria-label="Operation inspection">
          <TabsTrigger value="request">Request</TabsTrigger>
          <TabsTrigger value="response">Response</TabsTrigger>
          <TabsTrigger value="mcp" disabled>
            MCP
          </TabsTrigger>
          <TabsTrigger value="metadata">Metadata</TabsTrigger>
        </TabsList>
        <TabsContent value="request">
          <InspectionGroup>
            <InspectionSection title="Query" count="1" defaultOpen={false}>
              <div className="ds-key-value">
                <code>expand</code>
                <code>customer</code>
              </div>
            </InspectionSection>
            <InspectionSection title="Headers" count="2" defaultOpen={false}>
              <div className="ds-key-value">
                <code>Content-Type</code>
                <code>application/json</code>
              </div>
              <div className="ds-key-value">
                <code>X-Request-ID</code>
                <code>req_1042</code>
              </div>
            </InspectionSection>
            <InspectionSection
              title="Body"
              actions={
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={copy ? 'Payload copied' : 'Copy request payload'}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(payload);
                      setCopy(true);
                    } catch {
                      setCopy(false);
                    }
                  }}
                >
                  <RiFileCopyLine aria-hidden="true" />
                </Button>
              }
            >
              <Editor
                height="280px"
                language="json"
                value={payload}
                theme={theme === 'dark' ? 'inspectr-dark' : 'inspectr-light'}
                beforeMount={defineMonacoThemes}
                options={{
                  readOnly: true,
                  minimap: { enabled: false },
                  fontFamily: INSPECTR_MONACO_FONT,
                  fontSize: 13,
                  tabSize: 2,
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  padding: { top: 12, bottom: 12 }
                }}
              />
            </InspectionSection>
          </InspectionGroup>
        </TabsContent>
        <TabsContent value="response">
          <InspectionGroup>
            <InspectionSection title="Headers" count="1">
              <div className="ds-key-value">
                <code>Content-Type</code>
                <code>application/json</code>
              </div>
            </InspectionSection>
            <InspectionSection title="Body">
              <pre className="ds-code">
                {'{\n  "id": "checkout_1042",\n  "status": "created"\n}'}
              </pre>
            </InspectionSection>
          </InspectionGroup>
        </TabsContent>
        <TabsContent value="metadata">
          <InspectionGroup>
            <InspectionSection title="Timing">
              <div className="ds-key-value">
                <span>Response received</span>
                <code>184 ms</code>
              </div>
            </InspectionSection>
          </InspectionGroup>
        </TabsContent>
      </Tabs>
    </div>
  );
}
function OperationRows() {
  return (
    <div className="ds-operation-list">
      <div className="ds-list-toolbar">
        <label className="ds-search">
          <RiSearchLine aria-hidden="true" />
          <Input aria-label="Search operations specimen" placeholder="Search requests" />
        </label>
        <IconButton label="Filter list specimen">
          <RiFilter3Line />
        </IconButton>
      </div>
      <div className="ds-list-header">
        <span>Status</span>
        <span>Method</span>
        <span>Path</span>
        <span>Duration</span>
      </div>
      <div className="ds-day">
        <time>2026-11-27</time>
      </div>
      {[
        [201, 'POST', '/v1/checkouts', '184 ms'],
        [200, 'GET', '/v1/products', '26 ms'],
        [500, 'POST', '/webhooks/payments', '510 ms']
      ].map(([status, method, path, duration], index) => (
        <div className="ds-list-row" data-selected={index === 0 ? 'true' : undefined} key={path}>
          <StatusBadge status={status} />
          <MethodLabel method={method} />
          <code>{path}</code>
          <span>{duration}</span>
        </div>
      ))}
    </div>
  );
}
function DesignSystem({ theme = 'light' }) {
  return (
    <InspectrTheme theme={theme} className="ds-page">
      <header className="ds-page-header">
        <div>
          <span className="ds-wordmark">Inspectr</span>
          <span className="ds-caption">Design system / Phase 5</span>
        </div>
        <a href="#inspection">
          Inspection pattern
          <RiArrowRightLine aria-hidden="true" />
        </a>
      </header>
      <main className="ds-page-content">
        <div className="ds-intro">
          <h1>A clear view of every request.</h1>
          <p>Compact controls, readable technical detail and color that carries meaning.</p>
        </div>
        <Section
          id="typography"
          title="Typography"
          description="IBM Plex Sans for the interface. JetBrains Mono for payloads, paths and precise values."
        >
          <div className="ds-type-list">
            <div>
              <span>16 / 24 · 600</span>
              <h3>Request details</h3>
            </div>
            <div>
              <span>13 / 20 · 400</span>
              <p>Received 27 Nov 2026, 10:42:16 · 184 ms · 1.25 KB</p>
            </div>
            <div>
              <span>12 / 16 · 500</span>
              <strong className="ds-caption">Headers and request metadata</strong>
            </div>
            <div>
              <span>13 / 20 · mono</span>
              <code>{'"request_id": "req_1042"'}</code>
            </div>
          </div>
        </Section>
        <Section
          id="palette"
          title="Surfaces and emphasis"
          description="Neutral structure, pale blue selection and cobalt actions."
        >
          <Palette />
        </Section>
        <Section
          id="controls"
          title="Controls and feedback"
          description="32px standard controls. 28px secondary footer controls. Visible keyboard focus."
        >
          <Controls />
        </Section>
        <Section
          id="labels"
          title="Signals and categories"
          description="Recognizable methods, status codes and protocol identities."
        >
          <Labels />
        </Section>
        <Section
          id="structure"
          title="Hierarchy and density"
          description="Heading bands connect to rows. Dates divide traffic without adding noise."
        >
          <OperationRows />
        </Section>
        <Section
          id="inspection"
          title="Inspection sections"
          description="Headers, query and body expand independently. Monaco remains the payload viewer."
        >
          <Inspection theme={theme} />
        </Section>
      </main>
      <footer className="ds-page-footer">
        Foundation ready for screen adoption. Light mode is the visual review target.
      </footer>
    </InspectrTheme>
  );
}
export const Light = { args: { theme: 'light' }, render: (args) => <DesignSystem {...args} /> };
export const DarkCompatibility = {
  args: { theme: 'dark' },
  render: (args) => <DesignSystem {...args} />
};
export const EmbeddedThemes = {
  render: () => (
    <div className="ds-host">
      <header>
        <h1>Two Inspectr instances</h1>
        <p>Host typography and colors stay independent.</p>
      </header>
      <div className="ds-embed-grid">
        {[
          {
            name: 'Customer workspace',
            tokens: {
              surfaceBackground: '#f6fafc',
              surfaceMuted: '#e1f3f7',
              textPrimary: '#18313a',
              textSecondary: '#24515c',
              borderSubtle: '#8ab8c4',
              accentPrimary: '#086577',
              accentPrimaryContrast: '#ffffff'
            }
          },
          {
            name: 'Operations workspace',
            tokens: {
              surfaceBackground: '#101820',
              surfaceMuted: '#243746',
              textPrimary: '#f0f4f8',
              textSecondary: '#d0dde6',
              borderSubtle: '#708898',
              accentPrimary: '#e9a8ff',
              accentPrimaryContrast: '#30113d'
            }
          }
        ].map((entry, index) => (
          <InspectrTheme
            className="ds-embed"
            key={entry.name}
            theme={index ? 'dark' : 'light'}
            themeConfig={entry}
          >
            <h2>{entry.name}</h2>
            <p className="ds-caption">Legacy seven-token overrides, including portaled menus.</p>
            <Controls />
            <Labels />
          </InspectrTheme>
        ))}
      </div>
    </div>
  )
};

export const HttpStatusRanges = {
  render: () => (
    <div className="grid grid-cols-2 max-[700px]:grid-cols-1">
      {['light', 'dark'].map((theme) => (
        <InspectrTheme key={theme} theme={theme} className="flex flex-col gap-5 bg-background p-6">
          <h2 className="text-sm font-semibold">HTTP status ranges, {theme}</h2>
          {[
            [101, '1xx Informational'],
            [200, '2xx Success'],
            [302, '3xx Redirection'],
            [404, '4xx Client error'],
            [503, '5xx Server error'],
            ['Unavailable', 'No response']
          ].map(([status, label]) => (
            <div key={label} className="flex items-center justify-between gap-4 text-[13px]">
              <span>{label}</span>
              <StatusBadge status={status} />
            </div>
          ))}
        </InspectrTheme>
      ))}
    </div>
  )
};
