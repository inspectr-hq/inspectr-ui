import React from 'react';
import LicensePlanBadge from '../src/components/usage/LicensePlanBadge.jsx';
import { InspectrTheme } from '../src/components/ui/theme.jsx';

export default {
  title: 'Components/Usage/LicensePlanBadge',
  component: LicensePlanBadge,
  decorators: [
    (Story) => (
      <InspectrTheme>
        <div className="p-4">
          <Story />
        </div>
      </InspectrTheme>
    )
  ],
  argTypes: { plan: { control: 'text' } }
};

export const OpenSource = { args: { plan: 'open_source' } };
export const Pro = { args: { plan: 'pro' } };
export const CustomPlan = { args: { plan: 'Custom license' } };
export const Unavailable = { args: { plan: undefined } };
export const AllPlans = () => (
  <div className="flex flex-wrap items-center gap-3">
    <LicensePlanBadge plan="open_source" />
    <LicensePlanBadge plan="pro" />
    <LicensePlanBadge plan="Custom license" />
    <LicensePlanBadge />
  </div>
);
