import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RequestDetail from '../../src/components/operations/RequestDetail.jsx';
import SettingsPanel from '../../src/components/operations/SettingsPanel.jsx';
import RequestListItem from '../../src/components/operations/RequestListItem.jsx';
import InspectrContext from '../../src/context/InspectrContext.jsx';

const stream = {
  id: 'mcp-stream',
  meta: { protocol: 'mcp', tags: [] },
  request: {
    method: 'POST',
    path: '/mcp/stream',
    url: 'https://api.acme.test/mcp/stream',
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'lookup_inventory' }
    })
  },
  response: {
    status: 200,
    headers: [{ name: 'Content-Type', value: 'text/event-stream' }],
    event_frames: []
  },
  timing: { duration: 198 }
};
const detail = (operation, props = {}) => (
  <InspectrContext.Provider
    value={{ client: {}, featureConfig: { actions: { allowReplay: false, allowExport: false } } }}
  >
    <RequestDetail operation={operation} {...props} />
  </InspectrContext.Provider>
);

describe('Request protocol badges', () => {
  it('identifies MCP tools over SSE and preserves separate tab navigation', async () => {
    const user = userEvent.setup(),
      setCurrentTab = vi.fn();
    render(detail(stream, { setCurrentTab }));
    const mcp = screen.getByRole('button', { name: 'Inspect MCP tool details', exact: true });
    expect(mcp).toHaveTextContent('MCP TOOL');
    expect(screen.queryByText('API', { exact: true })).toBeNull();
    await user.click(mcp);
    expect(setCurrentTab).toHaveBeenLastCalledWith('mcp');
    await user.click(screen.getByRole('button', { name: 'SSE' }));
    expect(setCurrentTab).toHaveBeenLastCalledWith('response');
  });
  it.each(['tool', 'resource', 'prompt'])(
    'uses nested %s metadata even when the top-level MCP object is empty',
    async (category) => {
      const user = userEvent.setup();
      const setCurrentTab = vi.fn();
      const method = { tool: 'tools/call', resource: 'resources/read', prompt: 'prompts/get' }[
        category
      ];
      render(
        detail(
          {
            ...stream,
            meta: { mcp: {}, tags: [] },
            response: { status: 200, meta: { trace: { mcp: { category, method } } } }
          },
          { setCurrentTab }
        )
      );
      const badge = screen.getByRole('button', {
        name: `Inspect MCP ${category} details`,
        exact: true
      });
      expect(badge).toBeVisible();
      expect(badge).toHaveTextContent(`MCP ${category.toUpperCase()}`);
      await user.click(badge);
      expect(setCurrentTab).toHaveBeenLastCalledWith('mcp');
    }
  );
  it('recognizes MCP in list mode while retaining API classification for ordinary JSON-RPC', () => {
    const { rerender } = render(
      <ul>
        <RequestListItem operation={stream} onSelect={vi.fn()} viewMode="list" />
      </ul>
    );
    expect(screen.getAllByText('lookup_inventory', { exact: true })[0]).toBeVisible();
    expect(screen.queryByText('API', { exact: true })).toBeNull();
    rerender(
      <ul>
        <RequestListItem
          operation={{ ...stream, meta: {}, response: { status: 200 } }}
          onSelect={vi.fn()}
          viewMode="list"
        />
      </ul>
    );
    expect(screen.getByText('API', { exact: true })).toBeVisible();
    expect(screen.queryByText('MCP', { exact: true })).toBeNull();
  });
  it('keeps the closed connection panel inert and restores it when opened', async () => {
    const user = userEvent.setup();
    render(
      <InspectrContext.Provider
        value={{
          apiEndpoint: 'http://localhost:4005',
          channel: 'demo',
          channelCode: '',
          connectionStatus: 'connected'
        }}
      >
        <SettingsPanel placement="header" />
      </InspectrContext.Provider>
    );
    const panel = document.getElementById('inspectr-connection-settings');
    expect(panel).toHaveAttribute('inert', '');
    await user.click(screen.getByRole('button', { name: 'connected, connection settings' }));
    expect(panel).not.toHaveAttribute('inert');
    await user.keyboard('{Escape}');
    expect(panel).toHaveAttribute('inert', '');
  });
});
