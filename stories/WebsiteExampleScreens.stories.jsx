import React from 'react';
import { GuideExampleScreen } from './Workspace.stories.jsx';
import { websiteExampleStoryMap } from './fixtures/guideExampleFixtures.js';

const storyFor = (id) => websiteExampleStoryMap.find((item) => item.story === id);
const createStory = (id, tabOverride) => {
  const example = storyFor(id);
  const Story = () => (
    <GuideExampleScreen
      operationId={example.operationId}
      operationIds={example.operationIds}
      tab={tabOverride || example.tab}
    />
  );

  Story.storyName = example.title;
  Story.parameters = { docs: { description: { story: example.description } } };
  return Story;
};

export default {
  title: 'Docs/Website Examples',
  parameters: { layout: 'fullscreen' }
};

export const McpServer = createStory('McpServer');
export const McpServerOpenAI = createStory('McpServerOpenAI');
export const N8nWorkflow = createStory('N8nWorkflow');
export const OllamaLLM = createStory('OllamaLLM');
export const OllamaResponse = createStory('OllamaLLM', 'response');
export const OnPremRESTAPI = createStory('OnPremRESTAPI');
export const EventCatalog = createStory('EventCatalog');
export const FastMCPServer = createStory('FastMCPServer');
export const GenericWebhooks = createStory('GenericWebhooks');
export const StripeWebhooks = createStory('StripeWebhooks');
export const GitHubActions = createStory('GitHubActions');
export const PostmanNewmanBruno = createStory('PostmanNewmanBruno');
export const DotNet = createStory('DotNet');
export const Express = createStory('Express');
export const JavaSpring = createStory('JavaSpring');
export const LaravelPHP = createStory('LaravelPHP');
export const PHP = createStory('PHP');
export const Django = createStory('Django');
export const FastAPI = createStory('FastAPI');
export const Flask = createStory('Flask');
