// stories/RequestContent.stories.jsx
import React from 'react';
import RequestContent from '../src/components/operations/RequestContent.jsx';

export default {
  title: 'Components/Operations/RequestContent',
  component: RequestContent
};

const Template = (args) => <RequestContent {...args} />;

export const Default = Template.bind({});
Default.args = {
  operation: {
    request: {
      query_params: [{ key: 'search', value: 'test' }],
      headers: [{ key: 'Content-Type', value: 'application/json' }],
      body: JSON.stringify({ key: 'value' }, null, '\t')
    }
  }
};

export const EmptyBody = Template.bind({});
EmptyBody.args = {
  operation: {
    request: {
      query_params: [],
      headers: [],
      body: ''
    }
  }
};

export const CopyableHeadersAndQueryParams = Template.bind({});
CopyableHeadersAndQueryParams.args = {
  operation: {
    request: {
      query_params: [{ name: 'search', value: 'linen shirt' }],
      headers: [
        { name: 'X-Forwarded-Host', value: 'hello.in-spectr.lab' },
        {
          name: 'Authorization',
          value:
            'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
        }
      ],
      body: ''
    }
  }
};
