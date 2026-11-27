import { Copy } from 'lucide-react';
import { TabsList } from '@/components/ui/tabs';
import { IconButton, copyText } from './patterns';
import { pretty } from '@/fixtures';

export function McpOutputToolbar({ children, value, label }) {
  return (
    <div className="mcp-output-toolbar">
      <TabsList variant="line" aria-label="MCP output representation">
        {children}
      </TabsList>
      <IconButton
        variant="ghost"
        label={'Copy ' + label.toLowerCase()}
        icon={Copy}
        onClick={() => copyText(pretty(value) ?? '', label + ' copied')}
      />
    </div>
  );
}
