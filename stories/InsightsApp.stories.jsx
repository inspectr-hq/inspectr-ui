import React from 'react';
import InsightsApp from '../src/components/insights/InsightsApp.jsx';
import InspectrContext from '../src/context/InspectrContext.jsx';
import { createEventDB } from '../src/utils/eventDB.js';
import { createInsightsFixture } from './fixtures/insightsFixtures.js';

const InsightsStory = ({ mode = 'populated', delay = 0, view = 'endpoint', longPaths = false }) => {
  const fixture = React.useMemo(
    () => createInsightsFixture({ mode, delay, longPaths }),
    [mode, delay, longPaths]
  );
  React.useLayoutEffect(() => {
    window.history.replaceState(null, '', `#insights?view=${view}`);
  }, [view]);
  const eventDB = React.useMemo(
    () => createEventDB({ dbName: `InspectrInsightsStory-${mode}-${view}` }),
    [mode, view]
  );
  const client = fixture.client;

  React.useEffect(() => {
    let active = true;
    const seed = async () => {
      await eventDB.clearEvents();
      if (!active || mode === 'empty') return;
      await eventDB.bulkUpsertEvents(
        fixture.operations.map((operation) => ({
          id: operation.id,
          operation_id: operation.id,
          data: operation
        }))
      );
    };
    seed();
    return () => {
      active = false;
      eventDB.db.close();
    };
  }, [eventDB, mode, fixture]);

  return (
    <InspectrContext.Provider value={{ client, eventDB }}>
      <div className="min-h-screen bg-background">
        <InsightsApp />
      </div>
    </InspectrContext.Provider>
  );
};

export default {
  title: 'Apps/Insights/InsightsApp',
  component: InsightsApp
};

export const Populated = () => <InsightsStory />;
export const Empty = () => <InsightsStory mode="empty" />;
export const Loading = () => <InsightsStory mode="populated" delay={30000} />;
export const Error = () => <InsightsStory mode="error" />;

export const Table = () => <InsightsStory view="table" />;
export const Timeline = () => <InsightsStory view="timeline" />;
export const List = () => <InsightsStory view="list" />;
export const TraceExplorer = () => <InsightsStory view="trace" />;
export const TraceTimeline = () => <InsightsStory view="trace-timeline" />;
export const SeriesError = () => <InsightsStory mode="series-error" />;
export const RecoverableError = () => <InsightsStory mode="recoverable" />;
export const LongPaths = () => <InsightsStory longPaths />;
