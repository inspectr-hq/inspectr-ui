// A larger, deterministic catalog for reviewing the existing template browser.
const catalog = [
  {
    id: 'traffic',
    label: 'Traffic monitoring',
    description: 'Find failures, latency spikes, and unexpected responses.',
    path: 'operation.response.status',
    entries: [
      ['Server errors', 'Flag failed requests returning a server error.', 500],
      ['Unauthorized requests', 'Identify requests without valid authentication.', 401],
      ['Forbidden requests', 'Review requests blocked by access policies.', 403],
      ['Missing endpoints', 'Find clients calling routes that no longer exist.', 404],
      ['Rate-limited requests', 'Tag clients that have exceeded their request allowance.', 429],
      ['Upstream timeouts', 'Identify gateway timeouts when an upstream service takes too long.', 504],
      ['Service unavailable', 'Review operations captured while a downstream service is unavailable.', 503],
      ['Conflicting updates', 'Flag requests that conflict with the current resource state.', 409]
    ]
  },
  {
    id: 'payments',
    label: 'Payments and billing',
    description: 'Organize captured payment and subscription events.',
    path: 'operation.request.body.type',
    entries: [
      ['Failed payments', 'Tag payment failures for follow-up and replay.', 'payment.failed'],
      ['Successful payments', 'Identify successful payments in your captured event history.', 'payment.succeeded'],
      ['Refunded payments', 'Group refund notifications for reconciliation.', 'payment.refunded'],
      ['Subscription cancellations', 'Flag canceled subscriptions for downstream workflows.', 'subscription.canceled']
    ]
  },
  {
    id: 'webhooks',
    label: 'Webhook delivery',
    description: 'Inspect incoming events and delivery outcomes.',
    path: 'operation.request.body.event',
    entries: [
      ['Order created', 'Organize new-order webhook deliveries.', 'order.created'],
      ['Order updated', 'Track changes to previously captured orders.', 'order.updated'],
      ['Shipment dispatched', 'Tag dispatch events before reviewing fulfillment workflows.', 'shipment.dispatched'],
      ['Delivery failed', 'Find delivery failure notifications that need investigation.', 'delivery.failed']
    ]
  },
  {
    id: 'mcp',
    label: 'MCP operations',
    description: 'Inspect tools, resources, prompts, and discovery calls.',
    path: 'operation.request.body.method',
    entries: [
      ['Tool calls', 'Tag MCP tool invocations for focused inspection.', 'tools/call'],
      ['Tool discovery', 'Identify requests for the available MCP tools.', 'tools/list'],
      ['Resource reads', 'Group MCP requests that read resource content.', 'resources/read'],
      ['Prompt requests', 'Identify requests for a named MCP prompt.', 'prompts/get']
    ]
  },
  {
    id: 'security',
    label: 'Security and access',
    description: 'Review authentication and account security events.',
    path: 'operation.request.body.type',
    entries: [
      ['Failed sign-ins', 'Flag unsuccessful sign-in events for review.', 'login.failed'],
      ['Account lockouts', 'Find accounts locked after repeated authentication failures.', 'account.locked'],
      ['Credential rotations', 'Track notifications when an API credential is rotated.', 'credential.rotated'],
      ['Permission changes', 'Tag account permission changes for an access audit.', 'permissions.updated']
    ]
  },
  {
    id: 'environments',
    label: 'Environments',
    description: 'Separate traffic by the environment that produced it.',
    path: 'operation.metadata.environment',
    entries: [
      ['Production traffic', 'Tag operations captured in production.', 'production'],
      ['Staging traffic', 'Keep staging requests together during release verification.', 'staging'],
      ['Development traffic', 'Identify requests from your local development environment.', 'development'],
      ['Preview deployments', 'Group operations from temporary deployment previews.', 'preview']
    ]
  },
  {
    id: 'commerce',
    label: 'Commerce and fulfillment',
    description: 'Organize inventory and customer-order lifecycle events.',
    path: 'operation.request.body.type',
    entries: [
      ['Low inventory', 'Tag inventory alerts before a product runs out of stock.', 'inventory.low'],
      ['Back-in-stock events', 'Identify replenishment events sent by your inventory service.', 'inventory.restocked'],
      ['Orders awaiting fulfillment', 'Group paid orders waiting for fulfillment.', 'order.ready'],
      ['Returns received', 'Track returned items entering the warehouse workflow.', 'return.received']
    ]
  }
];

export const largeRuleTemplateGroups = catalog.map(({ path, entries, ...group }) => ({
  ...group,
  items: entries.map(([name, description, value], index) => ({
    id: `${group.id}-${index + 1}`,
    group_type: group.id,
    name,
    description,
    priority: 10,
    event: 'operation.received',
    expression: {
      op: 'and',
      args: [{ op: '==', left: { path }, right: value }]
    },
    actions: [{ type: 'tag', params: { tags: [`category:${group.id}`] } }]
  }))
}));
