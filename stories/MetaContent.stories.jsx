import React from 'react';
import MetaContent from '../src/components/operations/MetaContent.jsx';

export default {
  title: 'Components/Operations/MetaContent',
  component: MetaContent,
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 932, margin: '16px auto' }}>
        <Story />
      </div>
    )
  ]
};

const operation = {
  id: 'op-inventory-lookup',
  meta: {
    protocol: 'mcp',
    trace: { trace_id: 'trace-fulfillment-20261120' },
    inspectr: {
      guard: {
        'inspectr-auth-token': 'demo-token-staging',
        'inspectr-auth-key': 'warehouse-service'
      },
      directives: {
        'inspectr-response-status': 200,
        'inspectr-delay': 0,
        'inspectr-retry': false,
        'inspectr-policy': { retries: 2, backoff: { strategy: 'exponential', milliseconds: 250 } }
      }
    }
  }
};

export const GuardAndDirectives = { args: { operation } };
export const ArrayFields = {
  args: {
    operation: {
      ...operation,
      id: 'op-array-fields',
      meta: {
        ...operation.meta,
        inspectr: {
          guard: [{ name: 'inspectr-auth-token', value: 'demo-token-staging' }],
          directives: [
            { name: 'inspectr-response-status', value: 202 },
            {
              name: 'inspectr-label',
              value:
                'An intentionally long captured directive value that remains readable and wraps inside the inspection panel without breaking its borders or pushing its actions off screen.'
            }
          ]
        }
      }
    }
  }
};
export const CaptureContextOnly = {
  args: { operation: { id: 'op-http', meta: { trace: { trace_id: 'trace-http' } } } }
};
export const Empty = { args: {} };
