import React, { useState } from 'react';
import claudeIcon from '../../assets/icons/claude-color.svg';
import openaiIcon from '../../assets/icons/openai.svg';
import { InspectionCopyButton } from '../ui/inspection-details.jsx';
import { Button } from '../ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';

function ConfigurationCode({ code, label, title }) {
  return (
    <div className="mcp-config-code">
      <header>
        <span>{title}</span>
        <InspectionCopyButton value={code} label={label} variant="ghost" />
      </header>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

function OpenAiIcon() {
  return (
    <span
      className="mcp-openai-icon"
      style={{ maskImage: `url("${openaiIcon}")`, WebkitMaskImage: `url("${openaiIcon}")` }}
      aria-hidden="true"
    />
  );
}

export default function McpClientConfigurations({ localUrl, publicUrl }) {
  const [endpoint, setEndpoint] = useState('local');
  const usePublic = Boolean(publicUrl && (endpoint === 'public' || !localUrl));
  const url = usePublic ? publicUrl : localUrl;
  if (!url) return null;

  const claude = JSON.stringify(
    {
      mcpServers: { inspectr: { command: 'npx', args: ['-y', 'mcp-remote', url] } }
    },
    null,
    2
  );
  const openai = JSON.stringify(
    {
      tools: [{ type: 'mcp', server_label: 'inspectr', server_url: url }]
    },
    null,
    2
  );
  const codex = `[mcp_servers.inspectr]\nurl = ${JSON.stringify(url)}`;
  const codexCommand = `codex mcp add inspectr --url '${url.replaceAll("'", "'\\''")}'`;

  return (
    <section className="mcp-client-configs" aria-labelledby="mcp-client-config-title">
      <div className="mcp-config-heading">
        <div>
          <h3 id="mcp-client-config-title">Client configurations</h3>
          <p>Copy a configuration using your Inspectr MCP endpoint.</p>
        </div>
        {localUrl && publicUrl && (
          <div className="mcp-config-endpoints" role="group" aria-label="Configuration endpoint">
            <Button
              size="sm"
              variant={usePublic ? 'outline' : 'secondary'}
              aria-pressed={!usePublic}
              onClick={() => setEndpoint('local')}
            >
              Local
            </Button>
            <Button
              size="sm"
              variant={usePublic ? 'secondary' : 'outline'}
              aria-pressed={usePublic}
              onClick={() => setEndpoint('public')}
            >
              Public
            </Button>
          </div>
        )}
      </div>
      <Tabs defaultValue="claude" className="mcp-config-tabs">
        <TabsList aria-label="MCP client">
          <TabsTrigger value="claude">
            <img src={claudeIcon} alt="" /> Claude Desktop
          </TabsTrigger>
          <TabsTrigger value="codex">
            <OpenAiIcon /> Codex
          </TabsTrigger>
          <TabsTrigger value="openai">
            <OpenAiIcon /> ChatGPT
          </TabsTrigger>
        </TabsList>
        <TabsContent value="claude">
          <p>Add this entry to claude_desktop_config.json.</p>
          <ConfigurationCode
            code={claude}
            title="Claude Desktop JSON"
            label="Copy Claude Desktop configuration"
          />
          <p className="mcp-config-note">Node.js and npx are required for the local bridge.</p>
        </TabsContent>
        <TabsContent value="codex">
          <p>Add this entry to ~/.codex/config.toml to connect over HTTP.</p>
          <ConfigurationCode code={codex} title="config.toml" label="Copy Codex configuration" />
          <ConfigurationCode
            code={codexCommand}
            title="Codex CLI command"
            label="Copy Codex CLI command"
          />
        </TabsContent>
        <TabsContent value="openai">
          <p>Include this tools configuration in your Responses API request.</p>
          <ConfigurationCode
            code={openai}
            title="Responses API JSON"
            label="Copy ChatGPT API configuration"
          />
          {!usePublic && (
            <p className="mcp-config-note">
              OpenAI needs a reachable public HTTPS endpoint. Select Public when available, or
              configure a secure tunnel.
            </p>
          )}
        </TabsContent>
      </Tabs>
    </section>
  );
}
