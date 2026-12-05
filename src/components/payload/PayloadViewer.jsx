import React, { useState } from 'react';
import Editor from '@monaco-editor/react';
import { RiTextWrap } from '@remixicon/react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { useInspectrColorScheme } from '../ui/theme';
import { Button } from '../ui/button';
import { CodeBlockCopyButton } from '../ui/code-block';
import StructuredCodeBlock from './StructuredCodeBlock';
import { usePayloadExperiment } from './PayloadExperiment';
import { defineMonacoThemes, getMonacoTheme, INSPECTR_MONACO_FONT } from '../../utils/monacoTheme';
import '../../styles/payload-viewer.css';

export default function PayloadViewer({
  value = '',
  language = 'text',
  height = '320px',
  scopeKey = '',
  options = {},
  ...editorProps
}) {
  const colorScheme = useInspectrColorScheme();
  const enabled = usePayloadExperiment(),
    [engine, setEngine] = useState('monaco'),
    [codeVisited, setCodeVisited] = useState(false),
    [wrap, setWrap] = useState(false);
  const monaco = (
    <Editor
      height={height}
      language={language === 'text' ? 'plaintext' : language}
      value={value}
      theme={getMonacoTheme()}
      beforeMount={defineMonacoThemes}
      {...editorProps}
      {...(enabled ? { theme: colorScheme === 'dark' ? 'inspectr-dark' : 'inspectr-light' } : {})}
      options={{
        readOnly: true,
        minimap: { enabled: false },
        automaticLayout: true,
        fontFamily: INSPECTR_MONACO_FONT,
        fontSize: 13,
        lineHeight: 20,
        padding: { top: 12, bottom: 12 },
        renderLineHighlight: 'none',
        tabSize: 2,
        scrollBeyondLastLine: false,
        ...options,
        ...(enabled ? { wordWrap: wrap ? 'on' : 'off' } : {})
      }}
    />
  );
  if (!enabled) return monaco;
  return (
    <Tabs
      value={engine}
      onValueChange={(next) => {
        setEngine(next);
        if (next === 'code-block') setCodeVisited(true);
      }}
      className="payload-comparison"
      aria-label="Internal payload viewer comparison"
    >
      <div className="payload-comparison-toolbar">
        <TabsList aria-label="Payload viewer">
          <TabsTrigger value="monaco">Monaco</TabsTrigger>
          <TabsTrigger value="code-block">Code Block</TabsTrigger>
        </TabsList>
        <span className="payload-internal-label">Internal</span>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label="Wrap lines"
          title="Wrap lines"
          aria-pressed={wrap}
          onClick={() => setWrap((v) => !v)}
        >
          <RiTextWrap />
        </Button>
        <CodeBlockCopyButton value={value} label="Copy payload" />
      </div>
      <TabsContent value="monaco">{monaco}</TabsContent>
      <TabsContent value="code-block">
        {codeVisited ? (
          <StructuredCodeBlock
            key={JSON.stringify([scopeKey, language, value])}
            value={value}
            language={language}
            height={height}
            wrap={wrap}
          />
        ) : null}
      </TabsContent>
    </Tabs>
  );
}
