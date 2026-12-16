import React from 'react';
import McpContentItems from '../src/components/mcp/McpContentItems.jsx';
import '../src/components/mcp/mcp-inspection.css';

export default {
  title: 'Components/MCP/Content Item Types',
  component: McpContentItems
};

export const StandardTypes = () => (
  <div className="max-w-3xl p-4">
    <div className="mcp-content-items">
      <McpContentItems
        items={[
          {
            type: 'text',
            text: 'Inventory lookup completed. 18 items are available.'
          },
          {
            type: 'image',
            mimeType: 'image/png',
            description: 'Inventory chart preview'
          },
          {
            type: 'audio',
            mimeType: 'audio/wav'
          },
          {
            type: 'resource',
            resource: {
              uri: 'inspectr://inventory/stock',
              mimeType: 'application/json',
              text: JSON.stringify({ available: 18, reserved: 3 }, null, 2)
            }
          },
          {
            type: 'resource_link',
            name: 'Inventory operation',
            uri: 'inspectr://operations/op-mcp-inventory',
            description: 'Captured operation that produced this result.'
          }
        ]}
      />
    </div>
  </div>
);
