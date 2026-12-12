import React, { useMemo, useState } from 'react';
import PayloadViewer from '../src/components/payload/PayloadViewer.jsx';
import { PayloadExperimentProvider } from '../src/components/payload/PayloadExperiment.jsx';
import RequestContent from '../src/components/operations/RequestContent.jsx';
import ResponseContent from '../src/components/operations/ResponseContent.jsx';
import { InspectrTheme } from '../src/components/ui/theme.jsx';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '../src/components/ui/select';
import { payloadFixtures, payloadFixture, formatFixture } from './fixtures/payloadFixtures.js';

export default {
  title: 'Components/Payloads/ViewerComparison',
  component: PayloadViewer,
  parameters: { layout: 'padded' }
};

export function PayloadComparison({
  initialFixture = 'checkout-request',
  initialRepresentation = 'formatted',
  width
}) {
  const [selected, setSelected] = useState(initialFixture),
    [representation, setRepresentation] = useState(initialRepresentation);
  const fixture = payloadFixture(selected);
  const value = useMemo(
    () => (representation === 'raw' ? fixture.raw : formatFixture(fixture)),
    [fixture, representation]
  );
  return (
    <PayloadExperimentProvider enabled>
      <InspectrTheme theme="light">
        <div style={{ maxWidth: width || 1100, margin: '0 auto' }}>
          <div className="mb-3 flex flex-wrap items-end gap-3">
            <div className="min-w-0 flex-1">
              <label htmlFor="payload-fixture" className="mb-1 block text-ui font-medium">
                Payload example
              </label>
              <Select value={selected} onValueChange={setSelected}>
                <SelectTrigger id="payload-fixture">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {payloadFixtures.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="payload-representation" className="mb-1 block text-ui font-medium">
                Representation
              </label>
              <Select value={representation} onValueChange={setRepresentation}>
                <SelectTrigger id="payload-representation">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="formatted">Formatted</SelectItem>
                    <SelectItem value="raw">Raw</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
          <p className="mb-3 text-caption text-muted-foreground">{fixture.description}</p>
          <div className="overflow-hidden rounded-md border border-border">
            <PayloadViewer
              value={value}
              language={fixture.language}
              height="520px"
              scopeKey={fixture.id}
            />
          </div>
          <p className="mt-2 text-caption text-muted-foreground">
            Both engines receive identical text. Copy uses the complete selected representation,
            including folded lines. Manual text selection includes only visible lines.
          </p>
        </div>
      </InspectrTheme>
    </PayloadExperimentProvider>
  );
}
const sample = (id) => () => <PayloadComparison initialFixture={id} />;
export const CheckoutRequest = sample('checkout-request');
export const CreatedResponse = sample('created-response');
export const PaginatedCollection = sample('collection');
export const DeeplyNested = sample('deep-json');
export const ValidationError = sample('validation-error');
export const NullableEmptyValues = sample('nullable');
export const TopLevelNull = sample('null');
export const TopLevelFalse = sample('false');
export const TopLevelNumber = sample('number');
export const TopLevelString = sample('string');
export const SoapRequest = sample('soap-request');
export const SoapResponse = sample('soap-response');
export const SoapFault = sample('soap-fault');
export const XmlMixedContent = sample('mixed-xml');
export const MalformedXml = sample('invalid-xml');
export const PaymentWebhook = sample('webhook');
export const WebhookRetry = sample('webhook-retry');
export const McpToolInput = sample('mcp-input');
export const McpStructuredOutput = sample('mcp-structured');
export const McpContentItems = sample('mcp-content');
export const McpToolsList = sample('mcp-tools');
export const McpResources = sample('mcp-resources');
export const McpPrompts = sample('mcp-prompts');
export const McpResourceRead = sample('mcp-resource-read');
export const McpPromptResult = sample('mcp-prompt-result');
export const WebhookMetadata = sample('webhook-metadata');
export const JsonRpcError = sample('mcp-error');
export const SseEvents = sample('sse');
export const SingleSseJson = sample('sse-json');
export const IncompleteSse = sample('sse-heartbeat');
export const TextLogs = sample('logs');
export const EmptyBody = sample('empty');
export const UnsupportedContentType = sample('unsupported');
export const UnicodeAndEscapes = sample('unicode');
export const MalformedJson = sample('invalid-json');
export const LongUnbrokenLine = sample('long-line');
export const LargeJson = sample('large-json');
export const LargeXml = sample('large-xml');
export const ColoringThreshold = sample('color-limit');
export const NarrowContainer = () => <PayloadComparison initialFixture="unicode" width={390} />;

function PanelComparison({ kind = 'request', fixtureId = 'checkout-request' }) {
  const [selected, setSelected] = useState(fixtureId),
    fixture = payloadFixture(selected);
  const operation = {
    id: `comparison-${fixture.id}`,
    request: {
      url: 'https://api.acme.test/v1/checkouts',
      path: '/v1/checkouts',
      method: 'POST',
      query_params: [{ name: 'warehouse', value: 'eu-west' }],
      headers: [
        {
          name: 'Content-Type',
          value:
            fixture.language === 'xml'
              ? 'application/xml'
              : fixture.language === 'json'
                ? 'application/json'
                : 'text/plain'
        }
      ],
      body: fixture.raw
    },
    response: {
      status: 201,
      headers: [
        {
          name: 'Content-Type',
          value:
            fixture.language === 'xml'
              ? 'application/xml'
              : fixture.language === 'json'
                ? 'application/json'
                : 'text/plain'
        }
      ],
      body: fixture.raw
    }
  };
  return (
    <PayloadExperimentProvider enabled>
      <InspectrTheme theme="light">
        <div style={{ maxWidth: 980, margin: '0 auto' }}>
          <label htmlFor="integrated-fixture" className="mb-1 block text-ui font-medium">
            Payload example
          </label>
          <Select value={selected} onValueChange={setSelected}>
            <SelectTrigger id="integrated-fixture">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {payloadFixtures.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <p className="my-3 text-caption text-muted-foreground">
            Real {kind} sections and actions. Open Query or Headers while folding/searching to check
            state retention. SSE transport keeps its existing dedicated viewer.
          </p>
          {kind === 'request' ? (
            <RequestContent operation={operation} />
          ) : (
            <ResponseContent operation={operation} />
          )}
        </div>
      </InspectrTheme>
    </PayloadExperimentProvider>
  );
}
export const RequestPanel = () => <PanelComparison />;
export const ResponsePanel = () => <PanelComparison kind="response" fixtureId="created-response" />;
export const XmlResponsePanel = () => <PanelComparison kind="response" fixtureId="soap-response" />;
export const XmlRequestPanel = () => <PanelComparison fixtureId="soap-request" />;
export const IndependentThemes = () => (
  <PayloadExperimentProvider enabled>
    <div className="grid grid-cols-2 gap-3">
      {['light', 'dark'].map((theme) => (
        <InspectrTheme key={theme} theme={theme}>
          <div className="rounded-md border border-border bg-background p-3">
            <h2 className="mb-2 text-ui font-semibold text-foreground">
              {theme === 'light' ? 'Light' : 'Dark'} embedded viewer
            </h2>
            <PayloadViewer
              language="json"
              value={formatFixture(payloadFixture('unicode'))}
              scopeKey={theme}
              height="380px"
            />
          </div>
        </InspectrTheme>
      ))}
    </div>
  </PayloadExperimentProvider>
);
