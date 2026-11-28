import React from 'react';
import Editor from '@monaco-editor/react';
import { Badge } from '../ui/badge';
import { TabsList } from '../ui/tabs';
import { ProtocolIcon } from '../ui/operation-labels.jsx';
import { cn } from '../../lib/utils';
import { pretty, InspectionCopyButton as McpCopyButton } from '../ui/inspection-details.jsx';
export {
  pretty,
  InspectionCopyButton as McpCopyButton,
  DetailSection
} from '../ui/inspection-details.jsx';
import {
  defineMonacoThemes,
  getMonacoTheme,
  INSPECTR_MONACO_FONT
} from '../../utils/monacoTheme.js';

export function CodeSurface({ value, language = 'json' }) {
  const text = pretty(value);
  const lines = text.split('\n').length;
  return (
    <div className="code-surface">
      <Editor
        height={`${Math.min(640, Math.max(60, lines * 20 + 20))}px`}
        language={language}
        value={text}
        theme={getMonacoTheme()}
        beforeMount={defineMonacoThemes}
        options={{
          readOnly: true,
          domReadOnly: true,
          minimap: { enabled: false },
          automaticLayout: true,
          fontFamily: INSPECTR_MONACO_FONT,
          fontSize: 13,
          lineHeight: 20,
          lineNumbersMinChars: 3,
          padding: { top: 10, bottom: 10 },
          renderLineHighlight: 'none',
          tabSize: 2,
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          folding: true
        }}
      />
    </div>
  );
}

const categoryKind = (category, method = '') => {
  const value = category || method.split('/')[0];
  return { tools: 'tool', resources: 'resource', prompts: 'prompt' }[value] || value || 'system';
};
export function McpCategoryIcon({ category, method }) {
  const kind = categoryKind(category, method);
  return (
    <ProtocolIcon
      kind={kind}
      className={cn('mcp-category-icon', {
        'text-mcp-tool-foreground': kind === 'tool',
        'text-mcp-resource-foreground': kind === 'resource',
        'text-mcp-prompt-foreground': kind === 'prompt'
      })}
    />
  );
}
export function McpCategoryBadge({ category, method, children }) {
  const kind = categoryKind(category, method);
  return (
    <Badge
      variant={['tool', 'resource', 'prompt'].includes(kind) ? `mcp-${kind}` : 'secondary'}
      className="mcp-category-badge"
    >
      <McpCategoryIcon category={kind} />
      <span className="mcp-category-label">{children}</span>
    </Badge>
  );
}
export function McpOutputToolbar({ value, label, children }) {
  return (
    <div className="mcp-output-toolbar">
      <TabsList aria-label="MCP output representation">{children}</TabsList>
      <McpCopyButton value={value} label={`Copy ${label}`} />
    </div>
  );
}
