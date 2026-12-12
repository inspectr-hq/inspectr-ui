import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RequestContent from '../../src/components/operations/RequestContent.jsx';
import { payloadFixtures, formatFixture } from '../../stories/fixtures/payloadFixtures.js';
import PayloadViewer from '../../src/components/payload/PayloadViewer.jsx';
import { InspectrTheme } from '../../src/components/ui/theme.jsx';
import {
  PayloadExperimentProvider,
  payloadExperimentEnabled
} from '../../src/components/payload/PayloadExperiment.jsx';
import { createPayloadModel } from '../../src/utils/payloadModel.js';

const value = JSON.stringify(
  { order: { id: 'needle', items: [{ sku: 'second needle' }] }, other: { name: 'sibling' } },
  null,
  2
);
const view = (props = {}) => (
  <PayloadExperimentProvider enabled>
    <PayloadViewer value={value} language="json" scopeKey="op-one" {...props} />
  </PayloadExperimentProvider>
);
const enable = async (user) =>
  user.click(screen.getByRole('tab', { name: 'Code Block', exact: true }));

describe('Internal payload viewer', () => {
  it('updates the default Monaco viewer when the owning Inspectr theme changes', () => {
    const mounted = render(
      <InspectrTheme theme="dark">
        <PayloadViewer value={value} language="json" />
      </InspectrTheme>
    );
    expect(screen.getByTestId('payload-editor')).toHaveAttribute(
      'data-monaco-theme',
      'inspectr-dark'
    );
    mounted.rerender(
      <InspectrTheme theme="light">
        <PayloadViewer value={value} language="json" />
      </InspectrTheme>
    );
    expect(screen.getByTestId('payload-editor')).toHaveAttribute(
      'data-monaco-theme',
      'inspectr-light'
    );
  });
  it('defaults to Monaco and ignores development URL opt-in in production', () => {
    expect(payloadExperimentEnabled(false, '?inspectr_payload_viewer=compare')).toBe(false);
    expect(payloadExperimentEnabled(true, '?inspectr_payload_viewer=compare')).toBe(true);
    render(<PayloadViewer value={value} language="json" />);
    expect(screen.getByTestId('payload-editor')).toHaveTextContent('needle');
    expect(screen.queryByRole('tab', { name: 'Code Block' })).toBeNull();
  });
  it('folds nodes independently, restores child folds and reveals a searched descendant', async () => {
    const user = userEvent.setup();
    render(view());
    await enable(user);
    const region = screen.getByRole('region', { name: 'Payload code' });
    await user.click(screen.getByRole('button', { name: 'Fold object at line 2' }));
    expect(region).not.toHaveTextContent('second needle');
    expect(region).toHaveTextContent('sibling');
    await user.click(screen.getByRole('button', { name: 'Find in payload' }));
    await user.type(screen.getByRole('searchbox', { name: 'Find in payload' }), 'second needle');
    expect(region).toHaveTextContent('second needle');
    expect(screen.getByRole('status', { name: 'Find results' })).toHaveTextContent('1 of 1');
  });
  it('counts hidden matches, navigates them and scopes keyboard shortcuts to the viewer', async () => {
    const user = userEvent.setup();
    render(view());
    await enable(user);
    await user.click(screen.getByRole('button', { name: 'Fold all' }));
    const region = screen.getByRole('region', { name: 'Payload code' });
    region.focus();
    await user.keyboard('{Control>}f{/Control}');
    const search = screen.getByRole('searchbox', { name: 'Find in payload' });
    expect(search).toHaveFocus();
    await user.type(search, 'needle');
    expect(screen.getByRole('status', { name: 'Find results' })).toHaveTextContent('1 of 2');
    await user.keyboard('{Enter}');
    expect(screen.getByRole('status', { name: 'Find results' })).toHaveTextContent('2 of 2');
    await user.keyboard('{Shift>}{Enter}{/Shift}');
    expect(screen.getByRole('status', { name: 'Find results' })).toHaveTextContent('1 of 2');
    await user.clear(search);
    await user.type(search, '[[not regex');
    expect(screen.getByRole('status', { name: 'Find results' })).toHaveTextContent('0 of 0');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(region).toHaveFocus();
  });
  it('copies the complete displayed text even while folded, including blank lines and Unicode', async () => {
    const user = userEvent.setup(),
      text = 'hello 😀\n\nworld\n';
    vi.spyOn(navigator.clipboard, 'writeText');
    render(view({ value: text, language: 'text' }));
    await enable(user);
    await user.click(screen.getByRole('button', { name: 'Copy payload' }));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(text);
  });
  it('resets folds and search when the operation or payload changes', async () => {
    const user = userEvent.setup();
    const mounted = render(view());
    await enable(user);
    await user.click(screen.getByRole('button', { name: 'Fold all' }));
    await user.click(screen.getByRole('button', { name: 'Find in payload' }));
    await user.type(screen.getByRole('searchbox'), 'needle');
    mounted.rerender(view({ scopeKey: 'op-two', value: '{\n "new": true\n}' }));
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.getByRole('region', { name: 'Payload code' })).toHaveTextContent('"new": true');
  });
  it('folds real XML elements while ignoring comments, CDATA and quoted > attributes', async () => {
    const xml =
      '<root test="a > b">\n  <!-- <fake> -->\n  <item>\n    <![CDATA[<fake>needle</fake>]]>\n  </item>\n</root>';
    const model = createPayloadModel(xml, 'xml');
    expect(model.error).toBeNull();
    expect(model.ranges.map((r) => r.kind)).toEqual(['root', 'item']);
    const user = userEvent.setup();
    render(view({ value: xml, language: 'xml' }));
    await enable(user);
    await user.click(screen.getByRole('button', { name: 'Fold item at line 3' }));
    expect(screen.getByRole('region', { name: 'Payload code' })).not.toHaveTextContent('needle');
    await user.click(screen.getByRole('button', { name: 'Unfold item at line 3' }));
    expect(screen.getByRole('region', { name: 'Payload code' })).toHaveTextContent('needle');
  });
  it('preserves invalid XML and does not inject markup into the page', async () => {
    const text = '<root><img onerror="alert(1)"></root>';
    const user = userEvent.setup();
    const { container } = render(view({ value: text, language: 'xml' }));
    await enable(user);
    expect(screen.getByText(/Invalid XML/)).toBeVisible();
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('region', { name: 'Payload code' })).toHaveTextContent(text);
  });
  it('retains folds while sibling request sections open and close', async () => {
    const user = userEvent.setup();
    render(
      <PayloadExperimentProvider enabled>
        <RequestContent
          operation={{
            id: 'integrated',
            request: {
              body: value,
              query_params: [{ name: 'q', value: 'one' }],
              headers: [{ name: 'Content-Type', value: 'application/json' }]
            }
          }}
        />
      </PayloadExperimentProvider>
    );
    await enable(user);
    await user.click(screen.getByRole('button', { name: 'Fold object at line 2' }));
    await user.click(screen.getByRole('button', { name: 'Query Parameters (1)' }));
    await user.click(screen.getByRole('button', { name: 'Headers', exact: true }));
    expect(screen.getByRole('region', { name: 'Payload code' })).not.toHaveTextContent(
      'second needle'
    );
    expect(screen.getByRole('button', { name: 'Unfold object at line 2' })).toBeVisible();
  });
  it('validates the named realistic fixture matrix, including XML and documented volume cases', () => {
    expect(payloadFixtures.length).toBeGreaterThanOrEqual(35);
    expect(new Set(payloadFixtures.map((f) => f.id)).size).toBe(payloadFixtures.length);
    for (const fixture of payloadFixtures) {
      const model = createPayloadModel(formatFixture(fixture), fixture.language);
      expect(!!model.error, fixture.id).toBe(fixture.id.startsWith('invalid-'));
      expect(model.lines.join('\n')).toBe(formatFixture(fixture));
    }
    expect(
      createPayloadModel(formatFixture(payloadFixtures.find((f) => f.id === 'color-limit')), 'json')
        .syntaxPaused
    ).toBe(true);
  });
  it('bounds large documents and searches across line pages without truncating copy', async () => {
    const user = userEvent.setup();
    const large = JSON.stringify(
      Array.from({ length: 800 }, (_, index) => `unique-${index}`),
      null,
      2
    );
    render(view({ value: large }));
    await enable(user);
    const region = screen.getByRole('region', { name: 'Payload code' });
    expect(region.querySelectorAll('[data-source-line]')).toHaveLength(500);
    await user.click(screen.getByRole('button', { name: 'Next lines' }));
    expect(region).toHaveTextContent('unique-799');
    await user.click(screen.getByRole('button', { name: 'Previous lines' }));
    expect(region).not.toHaveTextContent('unique-799');
    await user.click(screen.getByRole('button', { name: 'Find in payload' }));
    await user.type(screen.getByRole('searchbox'), 'unique-799');
    expect(region).toHaveTextContent('unique-799');
    expect(screen.getByRole('status', { name: 'Find results' })).toHaveTextContent('1 of 1');
  });
});
