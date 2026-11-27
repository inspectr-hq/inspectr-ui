import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import McpContent from '../../src/components/operations/McpContent.jsx';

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
});
