import React, { useState } from 'react';
import MonacoViewer from './MonacoViewer.jsx';
import { RiTextWrap } from '@remixicon/react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { Button } from '../ui/button';
import { CodeBlockCopyButton } from '../ui/code-block';
import StructuredCodeBlock from './StructuredCodeBlock';
import { usePayloadExperiment } from './PayloadExperiment';
import '../../styles/payload-viewer.css';

export default function PayloadViewer({
  value = '',
  language = 'text',
  height = '320px',
  scopeKey = '',
  options = {},
  ...editorProps
}) {
  const enabled = usePayloadExperiment(),
    [engine, setEngine] = useState('monaco'),
    [codeVisited, setCodeVisited] = useState(false),
    [wrap, setWrap] = useState(false);
  const monaco = (
    <MonacoViewer
      height={height}
      language={language === 'text' ? 'plaintext' : language}
      value={value}
      {...editorProps}
      options={{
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
