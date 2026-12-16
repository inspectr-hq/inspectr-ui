import React, { useCallback } from 'react';
import Editor from '@monaco-editor/react';
import { useInspectrColorScheme } from '../ui/theme.jsx';
import {
  defineMonacoThemes,
  getMonacoTheme,
  INSPECTR_MONACO_FONT
} from '../../utils/monacoTheme.js';

const inspectionOptions = {
  readOnly: true,
  minimap: { enabled: false },
  automaticLayout: true,
  lineHeight: 20,
  padding: { top: 12, bottom: 12 },
  renderLineHighlight: 'none',
  tabSize: 2,
  scrollBeyondLastLine: false
};

// Resource editors retain their existing editable/minimap defaults. Inspection
// viewers share read-only defaults; sizing and content state stay with callers.
export default function MonacoViewer({ profile = 'inspection', options, beforeMount, ...props }) {
  const colorScheme = useInspectrColorScheme();
  const configure = useCallback(
    (monaco) => {
      defineMonacoThemes(monaco);
      beforeMount?.(monaco);
    },
    [beforeMount]
  );
  return (
    <Editor
      {...props}
      beforeMount={configure}
      theme={getMonacoTheme(colorScheme)}
      options={{
        fontFamily: INSPECTR_MONACO_FONT,
        fontSize: 13,
        ...(profile === 'inspection' ? inspectionOptions : {}),
        ...options
      }}
    />
  );
}
