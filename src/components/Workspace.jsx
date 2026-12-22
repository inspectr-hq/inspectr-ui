// src/components/Workspace.jsx

import React, { useState, useEffect, useMemo } from 'react';
import { InspectrTheme } from './ui/theme.jsx';
import StatisticsApp from './StatisticsApp.jsx';
import AnalyticsApp from './analytics/AnalyticsApp.jsx';
import InspectrDashboardsApp from './dashboards/builder/InspectrDashboardsApp.jsx';
import InspectrApp from './InspectrApp.jsx';
import SettingsApp from './SettingsApp.jsx';
import InsightsApp from './insights/InsightsApp.jsx';
import TracingApp from './tracing/TracingApp.jsx';
import UsageApp from './UsageApp.jsx';
import RulesApp from './RulesApp.jsx';
import useHashRouter from '../hooks/useHashRouter.jsx';
import ToastNotification from './ToastNotification.jsx';
import DialogMockLaunch from './settings/DialogMockLaunch.jsx';
import DialogExportOperations from './operations/DialogExportOperations.jsx';
import DialogExportRecords from './operations/DialogExportRecords.jsx';
import DialogImportOperations from './operations/DialogImportOperations.jsx';
import { InspectrProvider, useInspectr } from '../context/InspectrContext';
import { useLiveQuery } from 'dexie-react-hooks';
import useInspectrStorage from '../hooks/useInspectrStorage.jsx';
import useFeaturePreview from '../hooks/useFeaturePreview.jsx';
import { normalizeTimestamp, isTimestampAfter } from '../utils/timestampUtils.js';
import DialogVersionUpdate from './DialogVersionUpdate.jsx';
import NotificationBadge from './NotificationBadge.jsx';
import RecordingToggle from './RecordingToggle.jsx';
import SettingsPanel from './operations/SettingsPanel.jsx';
import { Button } from './ui/button.jsx';
import { cn } from '../lib/utils';
import brandLogoColor from '../assets/brand_logo_color.svg';

function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

const BASE_NAVIGATION = [
  { name: 'Request History', slug: 'inspectr', component: InspectrApp },
  { name: 'Trace Explorer', slug: 'traces', component: TracingApp, hidden: true },
  { name: 'Insights', slug: 'insights', component: InsightsApp },
  { name: 'Statistics', slug: 'statistics', component: StatisticsApp },
  { name: 'Dashboards', slug: 'dashboards', component: InspectrDashboardsApp },
  { name: 'Analytics', slug: 'analytics', component: AnalyticsApp },
  { name: 'Usage', slug: 'usage', component: UsageApp },
  { name: 'Rules', slug: 'rules', component: RulesApp },
  { name: 'Settings', slug: 'settings', component: SettingsApp }
];

const NAVIGATION_MODULE_MAP = Object.freeze({
  inspectr: 'history',
  traces: 'trace',
  statistics: 'statistics',
  dashboards: 'dashboards',
  analytics: 'analytics',
  rules: 'rules',
  settings: 'settings'
});

const Logo = ({ className, ...props }) => (
  <img
    src={brandLogoColor}
    width="24"
    height="24"
    alt=""
    aria-hidden="true"
    className={className}
    {...props}
  />
);

export default function Workspace() {
  return (
    <InspectrProvider>
      <WorkspaceContent />
    </InspectrProvider>
  );
}

export function WorkspaceContent({ requestHistoryPageSize = 100 }) {
  const { eventDB, featureConfig } = useInspectr();
  const moduleFlags = featureConfig?.modules || {};
  const actionFlags = featureConfig?.actions || {};
  const allowExport = actionFlags.allowExport !== false;
  const [workspaceFeatureEnabled] = useFeaturePreview('feat_insights_display', false, true);

  // Deprecate old features
  useFeaturePreview('feat_export_mcp_server', false, true);
  useFeaturePreview('feat_rules_ui', false, true);

  const navigation = useMemo(() => {
    let items = BASE_NAVIGATION;

    if (workspaceFeatureEnabled !== true) {
      items = items.filter((item) => item.slug !== 'insights');
    }

    items = items.filter((item) => {
      const moduleKey = NAVIGATION_MODULE_MAP[item.slug];
      if (!moduleKey) return true;
      return moduleFlags[moduleKey] !== false;
    });

    if (!items.length) {
      return [BASE_NAVIGATION[0]];
    }

    return items;
  }, [workspaceFeatureEnabled, moduleFlags]);

  const [currentTab, setCurrentTab] = useState(() => navigation[0]);
  const { route, currentNav, handleTabClick } = useHashRouter(navigation);
  const visibleNavigation = useMemo(() => navigation.filter((item) => !item.hidden), [navigation]);
  const leftNavigation = visibleNavigation.filter(
    (item) => item.slug !== 'usage' && item.slug !== 'settings'
  );
  const rightNavigation = visibleNavigation.filter(
    (item) => item.slug === 'usage' || item.slug === 'settings'
  );
  const renderNavigationItem = (navItem) =>
    navItem.slug === 'inspectr' ? (
      <InspectrNavButton
        key={navItem.slug}
        navItem={navItem}
        isActive={navItem.slug === currentNav.slug}
        onClick={() => handleTabClick(navItem)}
        isCurrent={navItem.name === currentTab.name}
      />
    ) : (
      <button
        key={navItem.slug}
        onClick={() => handleTabClick(navItem)}
        className={classNames(
          navItem.slug === currentNav.slug
            ? 'border-primary text-primary'
            : 'border-transparent text-secondary-foreground hover:border-muted-foreground hover:text-foreground',
          'workspace-nav-item inline-flex h-12 shrink-0 items-center whitespace-nowrap border-b-2 px-0 text-[13px] font-normal'
        )}
        aria-current={navItem.name === currentTab.name ? 'page' : undefined}
      >
        {navItem.name}
      </button>
    );
  const ActiveComponent = currentNav.component;
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [themeModeValue, setThemeModeValue] = useInspectrStorage('workspaceTheme', 'light');
  const themeMode = themeModeValue === 'dark' ? 'dark' : 'light';
  const [recordStart, setRecordStart] = useInspectrStorage('recordStart', null);
  const [isRecording, setIsRecording] = useState(() => !!recordStart);
  useEffect(() => {
    setIsRecording(!!recordStart);
  }, [recordStart]);

  useEffect(() => {
    if (currentNav) {
      setCurrentTab(currentNav);
    }
  }, [currentNav]);

  const [isRecordExportOpen, setIsRecordExportOpen] = useState(false);
  const recordCount = useLiveQuery(async () => {
    if (!isRecording || !recordStart) return 0;
    return await eventDB.db.events.where('time').above(recordStart).count();
  }, [eventDB, isRecording, recordStart]);

  return (
    <>
      <DialogMockLaunch />

      <InspectrTheme
        theme={themeMode}
        className={`flex h-screen min-h-0 flex-col bg-background ${themeMode === 'dark' ? 'dark' : ''}`}
      >
        <div className="inspectr-workspace-header shrink-0 border-b border-border bg-header">
          <div className="flex min-h-12 items-center gap-6 px-4  max-[900px]:flex-wrap max-[900px]:gap-x-3 max-[900px]:gap-y-0 max-[900px]:pt-2">
            <a
              href="./"
              className="flex shrink-0 items-center gap-2 border-r border-border pr-5 text-xl font-bold tracking-tight text-foreground max-[900px]:border-0 max-[900px]:pr-0 dark:border-dark-inspectr-border"
            >
              <Logo className="shrink-0" aria-hidden="true" focusable="false" />
              <span>Inspectr</span>
            </a>
            <nav
              className="flex min-w-0 flex-1 items-center justify-between gap-3 max-[900px]:order-3 max-[900px]:basis-full max-[900px]:h-10"
              aria-label="Primary"
            >
              <div className="flex min-w-0 items-center gap-6 overflow-x-auto">
                {leftNavigation.map(renderNavigationItem)}
              </div>
              <div className="ml-2 flex shrink-0 items-center gap-6">
                {rightNavigation.map(renderNavigationItem)}
              </div>
            </nav>
            <div className="flex shrink-0 items-center gap-1 border-l border-border pl-4 max-[900px]:ml-auto max-[900px]:border-0 max-[900px]:pl-0 dark:border-dark-inspectr-border">
              <DialogVersionUpdate />
              <SettingsPanel placement="header" />
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Switch to ${themeMode === 'light' ? 'dark' : 'light'} mode`}
                title={`Switch to ${themeMode === 'light' ? 'dark' : 'light'} mode`}
                onClick={() => setThemeModeValue(themeMode === 'light' ? 'dark' : 'light')}
              >
                {themeMode === 'light' ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
                  </svg>
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                  </svg>
                )}
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Import capture"
                title="Import capture"
                onClick={() => setIsImportOpen(true)}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 15V3m0 0 4 4m-4-4L8 7" />
                  <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
                </svg>
              </Button>
              {allowExport ? (
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Export capture"
                  title="Export capture"
                  onClick={() => setIsExportOpen(true)}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 9v12m0 0 4-4m-4 4-4-4" />
                    <path d="M5 11V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6" />
                  </svg>
                </Button>
              ) : null}
              <RecordingToggle
                isRecording={isRecording}
                recordCount={recordCount}
                disabled={isRecordExportOpen}
                onClick={() => {
                  if (isRecording) {
                    if (allowExport && recordCount > 0) {
                      setIsRecordExportOpen(true);
                    } else {
                      setIsRecording(false);
                      setRecordStart(null);
                    }
                  } else {
                    setRecordStart(new Date().toISOString());
                    setIsRecording(true);
                  }
                }}
              />
            </div>
          </div>
        </div>

        {/* ——— Content Area ——— */}
        <div
          key={currentNav.slug}
          className={cn(
            'flex min-h-0 flex-1 flex-col',
            currentNav.slug === 'settings' ? 'overflow-hidden' : 'overflow-auto'
          )}
        >
          {[
            'insights',
            'statistics',
            'dashboards',
            'analytics',
            'settings',
            'usage',
            'rules',
            'traces'
          ].includes(currentNav.slug) ? (
            <div
              className={cn(
                'bg-background',
                !['statistics', 'usage'].includes(currentNav.slug) && 'bg-page-background',
                !['statistics', 'usage', 'settings'].includes(currentNav.slug) && 'p-4',
                ['analytics', 'dashboards'].includes(currentNav.slug) &&
                  'flex min-h-0 flex-1 flex-col',
                currentNav.slug === 'settings' && 'flex min-h-0 flex-1 flex-col overflow-hidden'
              )}
            >
              <ActiveComponent key={currentNav.slug} route={route} />
            </div>
          ) : (
            // InspectrApp takes care of its own layout now
            <InspectrApp
              key="inspectr"
              route={route}
              showConnectionPanel={false}
              fillContainer
              pageSize={requestHistoryPageSize}
            />
          )}
        </div>

        {/* Toast Notification from context */}
        <ToastNotificationFromContext />

        {/* Export/Import/Record dialogs */}
        {allowExport ? (
          <DialogExportOperations open={isExportOpen} onClose={() => setIsExportOpen(false)} />
        ) : null}
        <DialogImportOperations open={isImportOpen} onClose={() => setIsImportOpen(false)} />

        {allowExport ? (
          <DialogExportRecords
            open={isRecordExportOpen}
            onContinue={() => {
              // Simply close and keep recording
              setIsRecordExportOpen(false);
            }}
            onCancelRecording={() => {
              // Stop recording and clear start time
              setIsRecordExportOpen(false);
              setIsRecording(false);
              setRecordStart(null);
            }}
            onClose={() => setIsRecordExportOpen(false)}
            startTime={recordStart}
          />
        ) : null}
      </InspectrTheme>
    </>
  );
}

// Component to display toast notifications from context
const ToastNotificationFromContext = () => {
  const { toast, setToast } = useInspectr();

  if (!toast) return null;

  return (
    <ToastNotification
      message={toast.message}
      subMessage={toast.subMessage}
      type={toast.type}
      onClose={() => setToast(null)}
    />
  );
};

// Specialized nav button for the Inspectr tab that shows unread count and connection-colored badge
const InspectrNavButton = ({ navItem, isActive, onClick, isCurrent }) => {
  const { connectionStatus, eventDB } = useInspectr();
  const [lastSeenAt, setLastSeenAt] = useInspectrStorage('inspectrLastSeenAt', null);
  const [trackedLastSeenAt, setTrackedLastSeenAt] = useState(() => normalizeTimestamp(lastSeenAt));

  // Latest event time in Dexie
  const latestEventTime = useLiveQuery(async () => {
    try {
      const last = await eventDB.db.events.orderBy('time').last();
      return last?.time || null;
    } catch (e) {
      return null;
    }
  }, [eventDB]);

  // Count unread events newer than lastSeenAt
  const unreadCount = useLiveQuery(async () => {
    if (!trackedLastSeenAt) return 0;
    try {
      return await eventDB.db.events.where('time').above(trackedLastSeenAt).count();
    } catch (e) {
      return 0;
    }
  }, [eventDB, trackedLastSeenAt]);

  useEffect(() => {
    const normalizedLast = normalizeTimestamp(lastSeenAt);
    setTrackedLastSeenAt((prev) => {
      const normalizedPrev = normalizeTimestamp(prev);
      if (!normalizedLast) return normalizedPrev ? prev : null;
      if (isActive) {
        return normalizedLast;
      }
      if (!normalizedPrev) {
        return normalizedLast;
      }
      if (isTimestampAfter(normalizedLast, normalizedPrev)) {
        return normalizedPrev;
      }
      return normalizedLast;
    });
  }, [lastSeenAt, isActive]);

  const color =
    connectionStatus === 'connected'
      ? 'green'
      : connectionStatus === 'disconnected'
        ? 'red'
        : 'orange';

  const handleClick = () => {
    const normalizedLatest = normalizeTimestamp(latestEventTime) || new Date().toISOString();
    // Reset unread counter immediately when navigating to Request History
    setLastSeenAt((prev) => {
      const normalizedPrev = normalizeTimestamp(prev);
      const shouldUpdate = !normalizedPrev || isTimestampAfter(normalizedLatest, normalizedPrev);
      return shouldUpdate ? normalizedLatest : normalizedPrev;
    });
    setTrackedLastSeenAt(normalizedLatest);
    if (onClick) onClick();
  };

  return (
    <button
      key={navItem.slug}
      onClick={handleClick}
      className={classNames(
        isActive
          ? 'dark:text-inspectr-dark-brand border-inspectr-brand text-inspectr-brand'
          : 'border-transparent text-inspectr-content-emphasis hover:border-inspectr-content-subtle hover:text-inspectr-content-strong dark:text-dark-inspectr-content-emphasis hover:dark:border-dark-inspectr-content-subtle hover:dark:text-dark-inspectr-content-strong',
        'workspace-nav-item inline-flex h-12 items-center whitespace-nowrap border-b-2 px-0 text-[13px] font-normal relative'
      )}
      aria-current={isCurrent ? 'page' : undefined}
    >
      <span className="relative inline-flex items-center">
        <span>{navItem.name}</span>
        {!isActive && unreadCount > 0 && (
          <span className="absolute -top-2 right-0 translate-x-full pointer-events-none">
            <NotificationBadge count={unreadCount} color={color} />
          </span>
        )}
      </span>
    </button>
  );
};
