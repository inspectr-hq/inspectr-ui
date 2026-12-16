import mcpIcon from '@/assets/mcp.svg';
import { cn } from '@/lib/utils';

// Use the supplied SVG as a mask so its shape inherits the badge's color in either theme.
export function McpIcon({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn('protocol-icon mcp-icon', className)}
      style={{
        maskImage: `url(${JSON.stringify(mcpIcon)})`,
        WebkitMaskImage: `url(${JSON.stringify(mcpIcon)})`
      }}
    />
  );
}
