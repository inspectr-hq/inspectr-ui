import React from 'react';
import RulesApp from '../src/components/RulesApp.jsx';
import InspectrContext from '../src/context/InspectrContext.jsx';
import { createEventDB } from '../src/utils/eventDB.js';
import {
  rulesActions as mockActionsCatalog,
  ruleEvents as mockEvents,
  ruleOperators as mockOperatorCatalog,
  rules as mockRules,
  ruleTemplateGroups as mockRuleTemplateGroups,
  ruleTemplates as mockRuleTemplates,
  ruleTags as mockOperationTags,
  httpOperations
} from './fixtures/inspectrFixtures.js';
import { largeRuleTemplateGroups } from './fixtures/ruleTemplateCatalog.js';

const populatedTemplateGroups = [
  ...largeRuleTemplateGroups.map(({ items, ...group }) => group),
  ...mockRuleTemplateGroups
];
const populatedTemplates = [
  ...largeRuleTemplateGroups.flatMap((group) => group.items),
  ...mockRuleTemplates
];

const action = () => () => {};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const deepClone = (value) => JSON.parse(JSON.stringify(value));

const makeMockClient = (initialRules, options = {}) => {
  let rulesState = deepClone(initialRules ?? []);
  let tagsState = deepClone(options.tags ?? mockOperationTags);

  const list = async () => {
    await delay(options.delay ?? 80);
    if (options.error) throw new Error('Rules service unavailable');
    return { rules: deepClone(rulesState) };
  };

  const getEvents = async () => {
    await delay(50);
    return { events: deepClone(mockEvents) };
  };

  const getActions = async () => {
    await delay(60);
    return { actions: deepClone(mockActionsCatalog) };
  };

  const getOperators = async () => {
    await delay(40);
    return deepClone(mockOperatorCatalog);
  };

  const create = async (payload) => {
    await delay(100);
    const now = '2026-01-15T12:00:00.000Z';
    const created = {
      ...deepClone(payload),
      id: 'rule-story-created',
      created_at: now,
      updated_at: now
    };
    rulesState = [created, ...rulesState];
    return deepClone(created);
  };

  const replace = async (id, payload) => {
    await delay(100);
    const existing = rulesState.find((rule) => rule.id === id);
    const now = '2026-01-15T12:00:00.000Z';
    const next = {
      ...deepClone(payload),
      id,
      created_at: existing?.created_at ?? now,
      updated_at: now
    };
    rulesState = rulesState.map((rule) => (rule.id === id ? next : rule));
    return deepClone(next);
  };

  const update = async (id, payload) => {
    await delay(75);
    const existing = rulesState.find((rule) => rule.id === id);
    const now = '2026-01-15T12:00:00.000Z';
    const next = {
      ...existing,
      ...deepClone(payload),
      id,
      created_at: existing?.created_at ?? payload?.created_at ?? now,
      updated_at: now
    };
    rulesState = rulesState.map((rule) => (rule.id === id ? next : rule));
    return deepClone(next);
  };

  const remove = async (id) => {
    await delay(60);
    rulesState = rulesState.filter((rule) => rule.id !== id);
    return { status: 'ok' };
  };

  const applyToHistory = async (id, options = {}) => {
    await delay(120);
    return {
      processed: 100,
      matched_operations: 42,
      updated_operations: options.dryRun === false ? 19 : 0,
      duration_ms: 2800
    };
  };

  const rules = {
    list,
    getEvents,
    getActions,
    getOperators,
    create,
    replace,
    update,
    delete: remove,
    applyToHistory,
    importRules: async () => {
      await delay(80);
      return { rule: deepClone(mockRules[0]) };
    },
    export: async ({ id } = {}) => {
      const selected = rulesState.find((rule) => rule.id === id) || rulesState[0];
      return {
        blob: new Blob(
          [
            `name: ${selected?.name || 'Example rule'}\nevent: ${selected?.event || 'operation.received'}\n`
          ],
          { type: 'application/yaml' }
        ),
        filename: 'rules.yaml'
      };
    }
  };

  const operations = {
    listTags: async () => {
      await delay(50);
      return { tags: deepClone(tagsState) };
    },
    bulkDeleteTag: async ({ tag }) => {
      await delay(90);
      tagsState = tagsState.filter((item) => item !== tag);
      return { removed_tag: tag };
    }
  };

  return { rules, operations };
};

const RulesAppStory = ({
  initialRules,
  initialTags,
  mode = 'populated',
  templateGroups = mockRuleTemplateGroups,
  templates = mockRuleTemplates
}) => {
  const eventDB = React.useMemo(
    () => createEventDB({ dbName: `InspectrRulesStory-${mode}` }),
    [mode]
  );
  const client = React.useMemo(
    () =>
      makeMockClient(initialRules ?? mockRules, {
        tags: initialTags ?? mockOperationTags,
        delay: mode === 'loading' ? 30000 : undefined,
        error: mode === 'error'
      }),
    [initialRules, initialTags, mode]
  );

  const toastLogger = React.useMemo(() => action('toast'), []);

  React.useEffect(() => {
    const seed = async () => {
      await eventDB.clearEvents();
      await eventDB.bulkUpsertEvents(
        httpOperations.map((operation) => ({
          id: operation.id,
          operation_id: operation.id,
          data: operation
        }))
      );
    };

    seed();
    return () => eventDB.db.close();
  }, [eventDB]);

  React.useEffect(() => {
    const originalFetch = globalThis.fetch;
    const mockFetch = async (input, init) => {
      const url = typeof input === 'string' ? input : (input?.url ?? '');
      if (url.includes('/api/rules/templates/group-types')) {
        return {
          ok: true,
          status: 200,
          json: async () => deepClone(templateGroups)
        };
      }
      if (url.includes('/api/rules/templates')) {
        return {
          ok: true,
          status: 200,
          json: async () => deepClone(templates)
        };
      }
      return {
        ok: false,
        status: 404,
        json: async () => ({})
      };
    };
    globalThis.fetch = mockFetch;
    return () => {
      globalThis.fetch = originalFetch;
    };
  }, [templateGroups, templates]);

  const providerValue = React.useMemo(
    () => ({ client, eventDB, setToast: toastLogger, toast: null }),
    [client, eventDB, toastLogger]
  );

  return (
    <InspectrContext.Provider value={providerValue}>
      <div className="min-h-screen bg-background p-4">
        <RulesApp />
      </div>
    </InspectrContext.Provider>
  );
};

const Template = (args) => <RulesAppStory {...args} />;

export default {
  title: 'Apps/Rules/RulesApp',
  component: RulesApp
};

export const PopulatedWorkspace = Template.bind({});
PopulatedWorkspace.args = {
  initialRules: mockRules,
  initialTags: mockOperationTags,
  templateGroups: populatedTemplateGroups,
  templates: populatedTemplates
};

export const EmptyWorkspace = Template.bind({});
EmptyWorkspace.args = {
  initialRules: [],
  initialTags: ['segment:card']
};

export const Loading = Template.bind({});
Loading.args = { mode: 'loading' };

export const Error = Template.bind({});
Error.args = { mode: 'error' };
