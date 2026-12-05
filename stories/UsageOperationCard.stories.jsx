import React from 'react';
import UsageOperationCard from '../src/components/usage/UsageOperationCard.jsx';
import { InspectrTheme } from '../src/components/ui/theme.jsx';

export default {
  title: 'Components/Usage/UsageOperationCard',
  component: UsageOperationCard,
  decorators: [
    (Story) => (
      <InspectrTheme>
        <div className="p-4">
          <Story />
        </div>
      </InspectrTheme>
    )
  ],
  args: { title: 'Requests', kind: 'requests', total: 1842, proxy: 1240, ingress: 602 },
  render: (args) => (
    <div className="max-w-sm">
      <UsageOperationCard {...args} />
    </div>
  )
};

export const Requests = {};
export const Zero = { args: { total: 0, proxy: 0, ingress: 0 } };
export const MissingSources = { args: { total: 1842, proxy: 1240, ingress: null } };
export const AllOperations = () => (
  <div className="grid grid-cols-3 gap-3">
    <UsageOperationCard title="Requests" kind="requests" total={1842} proxy={1240} ingress={602} />
    <UsageOperationCard
      title="Responses"
      kind="responses"
      total={1805}
      proxy={1208}
      ingress={597}
    />
    <UsageOperationCard title="Event frames" kind="frames" total={560} proxy={410} ingress={150} />
  </div>
);
