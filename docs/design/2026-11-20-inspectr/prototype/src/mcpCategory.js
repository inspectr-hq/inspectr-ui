export function mcpKind(method = '', category = '') {
  const value = (method || category).toLowerCase();
  if (value.includes('tool')) return 'tool';
  if (value.includes('resource')) return 'resource';
  if (value.includes('prompt')) return 'prompt';
  return 'system';
}
export function mcpBadgeVariant(method, category) {
  const kind = mcpKind(method, category);
  return kind === 'system' ? 'secondary' : 'mcp-' + kind;
}
