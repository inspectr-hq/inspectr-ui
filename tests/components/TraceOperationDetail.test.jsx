import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import TraceOperationDetail from '../../src/components/tracing/TraceOperationDetail.jsx';
import TraceOperationMcpDetail from '../../src/components/tracing/TraceOperationMcpDetail.jsx';
import { TraceSummary } from '../../src/components/tracing/TraceInspection.jsx';

const http = {
  id: 'trace-http',
  method: 'POST',
  path: '/payments',
  host: 'api.test',
  status: 201,
  duration: 42,
  timestamp: '2026-11-20T13:58:00Z',
  correlationId: 'correlation-1',
  traceInfo: { trace_id: 'trace-1', source: 'inspectr-directive', generic: { vendor: 'acme' } },
  request: {
    headers: { 'Content-Type': 'application/json', 'X-Request': 'test' },
    body: '{"amount":42}'
  },
  response: {
    headers: [{ name: 'Content-Type', value: 'application/json' }],
    body: '{"accepted":true}'
  },
  raw: { meta: { proxy: { host: 'proxy.test' }, vendor: { source: 'gateway' } } },
  tags: [{ token: 'env:test', display: 'env:test' }]
};
const mcp = {
  ...http,
  id: 'call',
  status: 200,
  request: {
    body: {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'lookup', arguments: { sku: 'shirt' } }
    }
  },
  response: {
    body: {
      jsonrpc: '2.0',
      id: 3,
      result: { structuredContent: { stock: 0 }, content: [{ type: 'text', text: 'No stock' }] }
    }
  },
  raw: {
    meta: {
      mcp: {
        method: 'tools/call',
        category: 'tool',
        session_id: 'session-1',
        tokens: { request: 48, response: 32 }
      }
    }
  }
};

describe('Trace inspection contracts', () => {
  it('renders structured advanced metadata as JSON, preserves text and retains mounted editors', async () => {
    const user = userEvent.setup();
    const proxy = { instance: 'proxy-eu-1', forwarding: { retries: 0, enabled: true } };
    const ingress = [{ region: 'eu-west', healthy: true }];
    render(
      <TraceOperationDetail
        operation={{
          ...http,
          raw: {
            meta: { proxy, ingress: JSON.stringify(ingress), inspectr: '{incomplete capture' }
          }
        }}
      />
    );
    expect(screen.queryByRole('button', { name: 'Copy proxy' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Advanced metadata', exact: true }));
    const region = screen.getByRole('region', { name: 'Advanced metadata', exact: true });
    const editors = within(region).getAllByTestId('payload-editor');
    expect(editors).toHaveLength(2);
    expect(editors[0].textContent).toBe(JSON.stringify(proxy, null, 2));
    expect(editors[1].textContent).toBe(JSON.stringify(ingress, null, 2));
    expect(within(region).getByText('{incomplete capture')).toBeVisible();
    expect(within(region).getByText('acme')).toBeVisible();
    await user.click(within(region).getByRole('button', { name: 'Copy proxy' }));
    expect(await navigator.clipboard.readText()).toBe(JSON.stringify(proxy, null, 2));
    await user.click(screen.getByRole('button', { name: 'Advanced metadata', exact: true }));
    await user.click(screen.getByRole('button', { name: 'Advanced metadata', exact: true }));
    expect(within(region).getAllByTestId('payload-editor')[0]).toBe(editors[0]);
  });

  it('copies and downloads the original operation JSON with compact trace actions', async () => {
    const user = userEvent.setup();
    const operation = { ...http, raw: { id: 'raw-operation', method: 'POST' } };
    const createObjectURL = vi.fn(() => 'blob:trace-operation');
    const originalCreateObjectURL = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURL
    });
    let downloadName;
    const anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function () {
        downloadName = this.download;
      });

    try {
      render(<TraceSummary operation={operation} />);
      const copyButton = screen.getByRole('button', { name: 'Copy operation JSON' });
      const downloadButton = screen.getByRole('button', { name: 'Download operation JSON' });
      expect(copyButton).toHaveAttribute('data-size', 'icon-sm');
      expect(downloadButton).toHaveAttribute('data-size', 'icon-sm');

      await user.click(copyButton);
      expect(await navigator.clipboard.readText()).toBe(JSON.stringify(operation.raw, null, 2));

      await user.click(downloadButton);
      expect(createObjectURL).toHaveBeenCalledOnce();
      expect(createObjectURL.mock.calls[0][0]).toBeInstanceOf(Blob);
      expect(createObjectURL.mock.calls[0][0].type).toBe('application/json');
      expect(await createObjectURL.mock.calls[0][0].text()).toBe(
        JSON.stringify(operation.raw, null, 2)
      );
      expect(anchorClick).toHaveBeenCalledOnce();
      expect(downloadName).toBe('inspectr_operation_trace-http.json');
    } finally {
      if (originalCreateObjectURL) {
        Object.defineProperty(URL, 'createObjectURL', originalCreateObjectURL);
      } else {
        delete URL.createObjectURL;
      }
    }
  });
  it('groups HTTP details into independently expandable Request and Response sections', async () => {
    const user = userEvent.setup();
    render(<TraceOperationDetail operation={http} />);
    expect(screen.getByRole('button', { name: 'Request', exact: true })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    await user.click(screen.getByRole('button', { name: 'Request', exact: true }));
    expect(screen.getByRole('region', { name: 'Request body' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Response', exact: true })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    await user.click(screen.getByRole('button', { name: 'Request headers (2)' }));
    expect(screen.getByText('X-Request')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Copy Request body' }));
    expect(await navigator.clipboard.readText()).toBe('{\n  "amount": 42\n}');
    await user.click(screen.getByRole('button', { name: 'Response', exact: true }));
    await user.click(screen.getByRole('button', { name: 'Request', exact: true }));
    expect(screen.getByRole('region', { name: 'Response body' })).toBeVisible();
  });

  it('retains metadata, properties and SSE transport events and resets disclosures on selection', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <TraceOperationDetail
        operation={{
          ...http,
          response: {
            ...http.response,
            event_frames: [{ id: '1', event: 'update', data: { message: 'captured-event' } }]
          }
        }}
      />
    );
    expect(screen.getByText('correlation-1')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Response', exact: true }));
    await user.click(screen.getByRole('button', { name: 'Transport events (1)' }));
    expect(screen.getByText(/captured-event/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Advanced metadata', exact: true }));
    expect(screen.getByText(/proxy.test/)).toBeVisible();
    expect(screen.getByText(/acme/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Metadata', exact: true }));
    expect(screen.getByText(/gateway/)).toBeVisible();
    rerender(<TraceOperationDetail operation={{ ...http, id: 'next' }} />);
    expect(screen.getByRole('button', { name: 'Response', exact: true })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  it('copies the active MCP output representation and retains raw HTTP headers/body inspection', async () => {
    const user = userEvent.setup();
    render(<TraceOperationMcpDetail operation={mcp} />);
    expect(screen.getByText('session-1')).toBeVisible();
    expect(screen.getByText(/Total 80/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Copy Structured content' }));
    expect(await navigator.clipboard.readText()).toBe(
      JSON.stringify(mcp.response.body.result.structuredContent, null, 2)
    );
    await user.click(screen.getByRole('tab', { name: 'Content items', exact: true }));
    await user.click(screen.getByRole('button', { name: 'Copy Content items' }));
    expect(await navigator.clipboard.readText()).toBe(
      JSON.stringify(mcp.response.body.result.content, null, 2)
    );
    await user.click(screen.getByRole('tab', { name: 'Raw', exact: true }));
    expect(screen.getByRole('button', { name: 'Request', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    expect(screen.getByRole('button', { name: 'Response', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    expect(screen.getByRole('button', { name: 'Request headers (0)' })).toBeVisible();
  });

  it('filters the trace tool list by name, title and description', async () => {
    render(
      <TraceOperationMcpDetail
        operation={{
          ...mcp,
          id: 'tool-search',
          request: { body: { method: 'tools/list' } },
          raw: { meta: { mcp: { method: 'tools/list' } } },
          response: {
            body: {
              result: {
                tools: [
                  { name: 'lookup', title: 'Find item', description: 'Search inventory' },
                  { name: 'delete_item', description: 'Remove an item' }
                ]
              }
            }
          }
        }}
      />
    );
    const user = userEvent.setup();
    const search = screen.getByRole('textbox', { name: 'Search tools' });
    await user.type(search, 'INVENTORY');
    expect(screen.getByText('1 of 2 tools')).toBeVisible();
    expect(screen.queryByText('delete_item')).toBeNull();
    await user.clear(search);
    await user.type(search, 'Find item');
    expect(screen.getByText('1 of 2 tools')).toBeVisible();
    await user.clear(search);
    await user.type(search, 'missing');
    expect(screen.getByText('No tools match your search.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Clear tool search' }));
    expect(screen.getByText('2 of 2 tools')).toBeVisible();
  });

  it('keeps discovered tool schemas available for validation when navigating to a tool call', async () => {
    const { rerender } = render(
      <TraceOperationMcpDetail
        operation={{
          ...mcp,
          id: 'discovery',
          request: { body: { method: 'tools/list' } },
          raw: { meta: { mcp: { method: 'tools/list' } } },
          response: {
            body: {
              result: {
                tools: [
                  {
                    name: 'lookup',
                    inputSchema: {
                      type: 'object',
                      properties: { warehouse: { type: 'string' } },
                      required: ['warehouse']
                    }
                  }
                ]
              }
            }
          }
        }}
      />
    );
    expect(screen.getByRole('table', { name: 'lookup input schema' })).toBeVisible();
    rerender(<TraceOperationMcpDetail operation={mcp} />);
    expect(screen.getByText('Missing: warehouse')).toBeVisible();
    expect(screen.getByText('Extra: sku')).toBeVisible();
  });

  it('retains typed prompt messages and resource read content', async () => {
    const { rerender } = render(
      <TraceOperationMcpDetail
        operation={{
          ...mcp,
          id: 'prompt',
          request: {
            body: {
              method: 'prompts/get',
              params: { name: 'explain', arguments: { topic: 'HTTP' } }
            }
          },
          raw: { meta: { mcp: { method: 'prompts/get', category: 'prompt' } } },
          response: {
            body: {
              result: {
                messages: [
                  { role: 'assistant', content: { type: 'text', text: 'A useful explanation' } }
                ]
              }
            }
          }
        }}
      />
    );
    expect(screen.getByRole('tab', { name: 'Prompt', exact: true })).toBeVisible();
    expect(screen.getByText('A useful explanation')).toBeVisible();
    expect(screen.getByText('HTTP')).toBeVisible();
    rerender(
      <TraceOperationMcpDetail
        operation={{
          ...mcp,
          id: 'resource',
          request: { body: { method: 'resources/read', params: { uri: 'stock://today' } } },
          raw: { meta: { mcp: { method: 'resources/read', category: 'resource' } } },
          response: {
            body: {
              result: {
                contents: [
                  { uri: 'stock://today', mimeType: 'text/plain', text: 'Captured stock report' }
                ]
              }
            }
          }
        }}
      />
    );
    expect(screen.getByRole('tab', { name: 'Resource', exact: true })).toBeVisible();
    expect(screen.getByText('Captured stock report')).toBeVisible();
  });

  it('handles initialization, protocol errors and empty selection', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <TraceOperationMcpDetail
        operation={{
          ...mcp,
          id: 'session',
          request: {
            body: { method: 'initialize', params: { clientInfo: { name: 'Inspector' } } }
          },
          raw: { meta: { mcp: { method: 'initialize' } } },
          response: {
            body: {
              result: {
                protocolVersion: '2025-06-18',
                serverInfo: { name: 'Inventory', version: '2.0' },
                capabilities: { tools: {} }
              }
            }
          }
        }}
      />
    );
    expect(screen.getByRole('tab', { name: 'Session', exact: true })).toBeVisible();
    expect(screen.getByText('Inventory')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Server capabilities', exact: true }));
    expect(
      screen.getByRole('button', { name: 'Server capabilities', exact: true })
    ).toHaveAttribute('aria-expanded', 'false');
    rerender(
      <TraceOperationMcpDetail
        operation={{
          ...mcp,
          id: 'error',
          response: { body: { error: { code: -32602, message: 'Invalid params' } } }
        }}
      />
    );
    expect(screen.getByText('Protocol error')).toBeVisible();
    rerender(
      <TraceOperationMcpDetail
        operation={{
          ...mcp,
          id: 'initialization-error',
          request: { body: { method: 'initialize' } },
          raw: { meta: { mcp: { method: 'initialize' } } },
          response: { body: { error: { code: -32602, message: 'Unsupported client' } } }
        }}
      />
    );
    expect(screen.getByRole('region', { name: 'Protocol error' })).toBeVisible();
    rerender(<TraceOperationMcpDetail isLoading />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading trace details');
  });
});
