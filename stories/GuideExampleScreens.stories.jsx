import React from 'react';
import { GuideExampleScreen } from './Workspace.stories.jsx';
import { guideExampleStoryMap } from './fixtures/guideExampleFixtures.js';

const storyFor = (id) => guideExampleStoryMap.find((item) => item.story === id);
const renderGuideExample = (id) => {
  const example = storyFor(id);
  const isTrace = example.tab === 'trace';
  return (
    <GuideExampleScreen
      operationId={example.operationId}
      operationIds={example.operationIds}
      tab={example.tab}
      initialView={
        isTrace ? 'traces/trace-fastmcp-weather-demo/op-guide-fastmcp-tools-call' : undefined
      }
    />
  );
};

export default {
  title: 'Docs/Examples and Guides',
  parameters: { layout: 'fullscreen' }
};

export const ApiTrafficDebugging = () => renderGuideExample('GuideApiVersions');
ApiTrafficDebugging.storyName = 'API traffic debugging';
ApiTrafficDebugging.parameters = {
  docs: { description: { story: storyFor('GuideApiVersions').description } }
};

export const N8nWebhook = () => renderGuideExample('GuideN8nWebhook');
N8nWebhook.storyName = 'n8n webhook capture';
N8nWebhook.parameters = {
  docs: { description: { story: storyFor('GuideN8nWebhook').description } }
};

export const OllamaGenerate = () => renderGuideExample('GuideOllamaGenerate');
OllamaGenerate.storyName = 'Ollama generate request';
OllamaGenerate.parameters = {
  docs: { description: { story: storyFor('GuideOllamaGenerate').description } }
};

export const OnPremHealthCheck = () => renderGuideExample('GuideOnPremHealth');
OnPremHealthCheck.storyName = 'On-prem API health check';
OnPremHealthCheck.parameters = {
  docs: { description: { story: storyFor('GuideOnPremHealth').description } }
};

export const PublicApiSuccess = () => renderGuideExample('GuidePublicApiSuccess');
PublicApiSuccess.storyName = 'Proxied API success';
PublicApiSuccess.parameters = {
  docs: { description: { story: storyFor('GuidePublicApiSuccess').description } }
};

export const PublicApiError = () => renderGuideExample('GuidePublicApiError');
PublicApiError.storyName = 'Proxied API error';
PublicApiError.parameters = {
  docs: { description: { story: storyFor('GuidePublicApiError').description } }
};

export const FastMcpToolsList = () => renderGuideExample('GuideFastMcpToolsList');
FastMcpToolsList.storyName = 'FastMCP tool discovery';
FastMcpToolsList.parameters = {
  docs: { description: { story: storyFor('GuideFastMcpToolsList').description } }
};

export const FastMcpToolCall = () => renderGuideExample('GuideFastMcpToolCall');
FastMcpToolCall.storyName = 'FastMCP tool call';
FastMcpToolCall.parameters = {
  docs: { description: { story: storyFor('GuideFastMcpToolCall').description } }
};

export const FastMcpTrace = () => renderGuideExample('GuideFastMcpTrace');
FastMcpTrace.storyName = 'FastMCP trace';
FastMcpTrace.parameters = {
  docs: { description: { story: storyFor('GuideFastMcpTrace').description } }
};
