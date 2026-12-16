import React from 'react';
import { GuideExampleScreen } from './Workspace.stories.jsx';
import { websiteGuideStoryMap } from './fixtures/guideExampleFixtures.js';

const storyFor = (id) => websiteGuideStoryMap.find((item) => item.story === id);
const createStory = (id) => {
  const example = storyFor(id);
  const Story = () => (
    <GuideExampleScreen
      operationId={example.operationId}
      operationIds={example.operationIds || [example.operationId]}
      tab={example.tab}
    />
  );

  Story.storyName = example.title;
  Story.parameters = {
    docs: {
      description: {
        story: `${example.description} Source: /docs/${example.docsPath}/#${example.anchor}`
      }
    }
  };
  return Story;
};

export default {
  title: 'Docs/Website Guides',
  parameters: { layout: 'fullscreen' }
};

export const WebhookDebugging = createStory('WebhookDebugging');
export const HandlingCors = createStory('HandlingCors');
export const FrontendInspection = createStory('FrontendInspection');
export const ProxyPublicApi = createStory('ProxyPublicApi');
export const ExposingPublicly = createStory('ExposingPublicly');
export const ApiTrafficDebugging = createStory('ApiTrafficDebugging');
