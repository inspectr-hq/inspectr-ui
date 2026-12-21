import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import McpContent from '../../src/components/operations/McpContent.jsx';
import { McpArguments } from '../../src/components/mcp/McpResult.jsx';

const result = {
  structuredContent: { quantity: 14 },
  content: [{ type: 'text', text: 'Fourteen items available' }]
};
const operation = {
  id: 'mcp-tool-call',
  meta: { mcp: { method: 'tools/call', category: 'tool', tool_name: 'lookup_inventory' } },
  request: {
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'lookup_inventory', arguments: { sku: 'linen-shirt' } }
    })
  },
  response: { status: 200, body: JSON.stringify({ jsonrpc: '2.0', id: 3, result }) }
};

describe('MCP output migration contract', () => {
  it('formats structured argument values, keeps large JSON compact, and copies original values', async () => {
    const user = userEvent.setup();
    const filters = JSON.stringify({ status: 'active', owners: ['team-api', 'team-webhooks'] });
    const definition = JSON.stringify({
      tiles: Array.from({ length: 10 }, (_, index) => ({
        visualizationType: index % 2 ? 'TABLE' : 'RICH_TEXT',
        title: `Panel ${index + 1}`,
        columns: 12,
        configuration: {
          showTitle: true,
          content: `Panel content ${index + 1} `.repeat(8)
        }
      }))
    });
    const table = render(
      <McpArguments
        args={{
          sku: 'linen-shirt',
          quantity: 3,
          layers: ['inlet', 'outlet'],
          filters,
          definition
        }}
      />
    );

    expect(screen.getByText('linen-shirt')).toBeVisible();
    expect(screen.getByText('3', { exact: true })).toBeVisible();
    expect(screen.getAllByTestId('payload-editor')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Expand definition JSON' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    expect(screen.queryByText(definition, { exact: true })).not.toBeInTheDocument();

    const filterFormat = screen.getByRole('group', { name: 'filters value format' });
    await user.click(within(filterFormat).getByRole('button', { name: 'Raw' }));
    expect(screen.getByText(filters, { exact: true })).toBeVisible();
    await user.click(within(filterFormat).getByRole('button', { name: 'JSON' }));
    expect(
      screen
        .getAllByTestId('payload-editor')
        .some((editor) => editor.textContent === JSON.stringify(JSON.parse(filters), null, 2))
    ).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Copy filters value' }));
    expect(await navigator.clipboard.readText()).toBe(filters);

    await user.click(screen.getByRole('button', { name: 'Expand definition JSON' }));
    const definitionEditor = screen
      .getAllByTestId('payload-editor')
      .find((editor) => editor.textContent === JSON.stringify(JSON.parse(definition), null, 2));
    expect(definitionEditor).toBeVisible();
    expect(JSON.parse(definitionEditor.getAttribute('data-monaco-options')).folding).toBe(true);
    expect(screen.getByRole('button', { name: 'Collapse definition JSON' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    table.unmount();
  });

  it('retains independent Input and Output sections', async () => {
    const user = userEvent.setup();
    render(<McpContent operation={operation} />);
    expect(screen.getByText('linen-shirt', { exact: true })).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Output/ }));
    expect(screen.getByText('linen-shirt', { exact: true })).toBeVisible();
    expect(screen.queryByRole('tab', { name: 'Structured content' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Output/ }));
    expect(screen.getByRole('tab', { name: 'Structured content' })).toBeVisible();
  });
  it('copies exactly the active output representation from its toolbar', async () => {
    const user = userEvent.setup();
    render(<McpContent operation={operation} />);
    const output = screen.getByRole('region', { name: 'Output' });
    await user.click(within(output).getByRole('button', { name: 'Copy Structured content' }));
    expect(await navigator.clipboard.readText()).toBe(
      JSON.stringify(result.structuredContent, null, 2)
    );
    await user.click(within(output).getByRole('tab', { name: 'Content items' }));
    await user.click(within(output).getByRole('button', { name: 'Copy Content items' }));
    expect(await navigator.clipboard.readText()).toBe(JSON.stringify(result.content, null, 2));
    await user.click(within(output).getByRole('tab', { name: 'Raw content' }));
    await user.click(within(output).getByRole('button', { name: 'Copy Raw content' }));
    expect(await navigator.clipboard.readText()).toBe(
      JSON.stringify(JSON.parse(operation.response.body), null, 2)
    );
  });

  it('preserves protocol errors and valid falsy structured content', () => {
    const { rerender } = render(
      <McpContent
        operation={{
          ...operation,
          response: {
            status: 200,
            body: JSON.stringify({
              jsonrpc: '2.0',
              id: 3,
              error: { code: -32602, message: 'Invalid params' }
            })
          }
        }}
      />
    );
    expect(screen.getByText('Protocol error')).toBeVisible();
    rerender(
      <McpContent
        operation={{
          ...operation,
          response: {
            status: 200,
            body: JSON.stringify({ result: { structuredContent: false } })
          }
        }}
      />
    );
    expect(screen.getByRole('tab', { name: 'Structured content' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(
      within(screen.getByRole('tabpanel', { name: 'Structured content' })).getByText('false')
    ).toBeVisible();
  });

  it('resets output selection for a new operation and keeps catalog schemas available', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<McpContent operation={operation} />);
    await user.click(screen.getByRole('tab', { name: 'Raw content' }));
    const tools = [
      {
        name: 'lookup',
        description: 'Find stock',
        inputSchema: {
          type: 'object',
          properties: { sku: { type: 'string', description: 'Product code', minLength: 2 } },
          required: ['sku']
        },
        outputSchema: { type: 'object', properties: { count: { type: 'integer' } } },
        _meta: { version: 2 }
      }
    ];
    rerender(
      <McpContent
        operation={{
          ...operation,
          id: 'discovery',
          meta: { mcp: { method: 'tools/list' } },
          response: {
            event_frames: [
              {
                event: 'message',
                data: JSON.stringify({ jsonrpc: '2.0', id: 4, result: { tools } })
              }
            ]
          }
        }}
      />
    );
    expect(screen.getByRole('tab', { name: 'Tools (1)' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('table', { name: 'lookup input schema' })).toBeVisible();
    expect(screen.getByText('Product code')).toBeVisible();
    const search = screen.getByRole('textbox', { name: 'Search tools' });
    await user.type(search, 'missing');
    expect(screen.getByText('No tools match your search.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Clear tool search' }));
    expect(screen.getByText('1 of 1 tool')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Output schema' }));
    expect(screen.getByRole('table', { name: 'lookup output schema' })).toBeVisible();
  });
  it.each([
    [
      'resources',
      {
        name: 'catalog',
        uri: 'inventory://stock',
        mimeType: 'application/json',
        size: 1024,
        description: 'Stock feed',
        _meta: { source: 'warehouse' }
      },
      'Stock feed'
    ],
    [
      'prompts',
      {
        name: 'reorder',
        description: 'Prepare a reorder',
        arguments: [{ name: 'sku', required: true, description: 'Product identifier' }]
      },
      'Required. Product identifier'
    ]
  ])('retains the %s catalog and non-tool input parameters', async (kind, item, detail) => {
    const user = userEvent.setup();
    render(
      <McpContent
        operation={{
          ...operation,
          id: kind,
          meta: { mcp: { method: `${kind}/list` } },
          request: {
            body: { jsonrpc: '2.0', id: 0, method: `${kind}/list`, params: { cursor: 'next-page' } }
          },
          response: { body: { result: { [kind]: [item] } } }
        }}
      />
    );
    expect(
      screen.getByRole('tab', { name: `${kind[0].toUpperCase() + kind.slice(1)} (1)` })
    ).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText(detail)).toBeVisible();
    const search = screen.getByRole('textbox', { name: `Search ${kind}` });
    await user.type(search, kind === 'resources' ? 'inventory://stock' : 'reorder');
    expect(screen.getByText(`1 of 1 ${kind === 'resources' ? 'resource' : 'prompt'}`)).toBeVisible();
    await user.clear(search);
    await user.type(search, 'no matching entry');
    expect(screen.getByText(`No ${kind} match your search.`)).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: `Clear ${kind === 'resources' ? 'resource' : 'prompt'} search` })
    );
    expect(screen.getByText(detail)).toBeVisible();
    expect(screen.getByText('next-page')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Copy MCP input' }));
    expect(await navigator.clipboard.readText()).toBe(
      JSON.stringify({ cursor: 'next-page' }, null, 2)
    );
  });

  it('handles missing output, tool errors and switching out of MCP without conditional hooks', () => {
    const { rerender } = render(<McpContent operation={{ ...operation, response: null }} />);
    expect(screen.getByText('No response')).toBeVisible();
    expect(screen.getByText('No MCP output was captured.')).toBeVisible();
    rerender(
      <McpContent
        operation={{
          ...operation,
          response: {
            status: 200,
            body: { result: { isError: true, content: [{ type: 'text', text: 'Tool failed' }] } }
          }
        }}
      />
    );
    expect(screen.getByText('Error', { exact: true })).toBeVisible();
    expect(screen.getByText('Tool failed')).toBeVisible();
    rerender(<McpContent operation={{ id: 'plain-http' }} />);
    expect(screen.getByText('No MCP metadata')).toBeVisible();
  });
});
