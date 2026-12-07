import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RequestContent from '../../src/components/operations/RequestContent.jsx';

const operation = {
  id: 'request-1',
  request: {
    query_params: [{ name: 'warehouse', value: 'eu-west' }],
    headers: { 'x-request-id': 'req-123' },
    body: '{"cart_id":"cart-1"}'
  }
};

describe('RequestContent migration contract', () => {
  it('expands query and headers independently while preserving Body', async () => {
    const user = userEvent.setup();
    render(<RequestContent operation={operation} />);
    expect(screen.queryByText('warehouse', { exact: true })).not.toBeInTheDocument();
    expect(screen.getByTestId('payload-editor')).toHaveTextContent('cart-1');
    await user.click(screen.getByRole('button', { name: 'Query Parameters (1)' }));
    const headers = screen.getByRole('button', { name: 'Headers', exact: true });
    expect(headers).toHaveTextContent(/^Headers\s*\(1\)$/);
    await user.click(headers);
    expect(screen.getByText('eu-west')).toBeVisible();
    expect(screen.getByText('req-123')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Query Parameters (1)' }));
    expect(screen.queryByText('eu-west')).not.toBeInTheDocument();
    expect(screen.getByText('req-123')).toBeVisible();
    expect(screen.getByTestId('payload-editor')).toHaveTextContent('cart-1');
    await user.click(screen.getByRole('button', { name: 'Request Body' }));
    expect(screen.queryByTestId('payload-editor')).not.toBeInTheDocument();
    expect(screen.getByText('req-123')).toBeVisible();
  });

  it('supports captured header arrays and authentication badges', async () => {
    render(
      <RequestContent
        operation={{
          ...operation,
          request: {
            ...operation.request,
            headers: [{ name: 'Authorization', value: 'Bearer example-token' }]
          }
        }}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Headers', exact: true }));
    expect(screen.getByText('Bearer')).toBeVisible();
    expect(screen.getByText('Bearer example-token')).toBeVisible();
  });
});
