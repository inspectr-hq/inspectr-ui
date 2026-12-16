import { File, Hammer, MessageSquare, Server } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { mcpKind, mcpBadgeVariant } from '@/mcpCategory';

const icons = { tool: Hammer, resource: File, prompt: MessageSquare, system: Server };

export function McpCategoryIcon({ method, category }) {
  const kind = mcpKind(method, category);
  const Icon = icons[kind];
  return <Icon aria-hidden="true" className="mcp-category-icon" data-mcp-kind={kind} />;
}

export function McpCategoryBadge({ method, category, children, ...props }) {
  return (
    <Badge variant={mcpBadgeVariant(method, category)} {...props}>
      <McpCategoryIcon method={method} category={category} />
      <span className="mcp-category-label">{children}</span>
    </Badge>
  );
}
