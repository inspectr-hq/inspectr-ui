// src/components/Workspace.jsx

import React, { useState, useEffect, useMemo } from 'react';
import { InspectrTheme } from './ui/theme.jsx';
import DashBoardApp from './DashBoardApp.jsx';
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

function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

const BASE_NAVIGATION = [
  { name: 'Request History', slug: 'inspectr', component: InspectrApp },
  { name: 'Trace Explorer', slug: 'traces', component: TracingApp, hidden: true },
  { name: 'Insights', slug: 'insights', component: InsightsApp },
  { name: 'Statistics', slug: 'statistics', component: DashBoardApp },
  { name: 'Usage', slug: 'usage', component: UsageApp },
  { name: 'Rules', slug: 'rules', component: RulesApp },
  { name: 'Settings', slug: 'settings', component: SettingsApp }
];

const NAVIGATION_MODULE_MAP = Object.freeze({
  inspectr: 'history',
  traces: 'trace',
  statistics: 'statistics',
  rules: 'rules',
  settings: 'settings'
});

const Logo = (props) => (
  <svg
    fill="currentColor"
    height="24"
    width="24"
    viewBox="0 0 1648 1648"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path
      d="m610 216.654c-66.158 4.092-126.119 35.849-164.917 87.346-8.408 11.16-13.344 19.191-19.983 32.513-12.431 24.946-19.521 50.434-22.11 79.487-1.665 18.687-.854 826.238.841 837.939 7.867 54.284 32.465 101.134 70.706 134.667 16.297 14.291 32.283 24.657 53.963 34.991 16.889 8.05 34.568 13.468 60.5 18.541 9.019 1.764 52.201 1.795 61.5.044 26.487-4.989 43.97-10.341 61-18.675 15.131-7.406 21.53-11.135 60.5-35.267 20.813-12.887 23.095-14.298 29.5-18.24l13-8 13-8c6.901-4.247 12.593-7.767 29.54-18.271 5.796-3.593 12.771-7.863 15.5-9.49 2.728-1.626 8.56-5.19 12.96-7.921 4.4-2.73 72.575-44.711 151.5-93.29s150.925-92.918 160-98.531c9.075-5.612 24.15-14.936 33.5-20.719s23.075-14.234 30.5-18.78c85.169-52.142 120.029-73.942 130.014-81.304 40.974-30.211 68.344-69.764 81.788-118.194 13.864-49.94 8.549-104.847-14.809-153-16.836-34.708-41.252-62.432-74.993-85.154-4.125-2.778-17.625-11.26-30-18.849s-27-16.594-32.5-20.009c-5.5-3.416-109.45-67.427-231-142.246-306.386-188.593-335.221-206.352-350-215.553-30.562-19.028-59.301-29.911-90-34.083-11.697-1.59-30.408-2.514-39.5-1.952m-10.5 77.269c-39.541 6.402-76.013 29.73-97.661 62.467-13.001 19.66-19.718 38.39-22.802 63.584-1.472 12.028-1.434 802.191.04 818.026 1.861 19.998 6.142 35.48 14.415 52.133 17.942 36.114 53.025 64.18 91.508 73.203 3.575.839 8.975 2.118 12 2.844 8.221 1.973 40.343 1.613 49.971-.56 32.301-7.289 65.233-26.686 94.817-55.849 15.26-15.042 22.884-24.803 33.571-42.979 13.939-23.706 20.949-43.36 27.745-77.792 1.004-5.086 1.428-50 1.949-206.5.465-139.686 1.001-201.809 1.777-206 .611-3.3 1.608-9.15 2.217-13 1.672-10.583 4.039-21.117 7.191-32 8.179-28.247 20.714-55.13 37.188-79.751 24.262-36.262 53.189-63.572 93.074-87.872 4.95-3.016 12.825-7.435 17.5-9.82s8.95-4.668 9.5-5.074c3.565-2.63 34.688-13.266 52.465-17.93 6.2-1.627 11.49-3.174 11.754-3.439 1.003-1.002-1.016-2.602-10.967-8.689-5.639-3.449-16.552-10.172-24.252-14.94-13.435-8.319-31.76-19.604-58.5-36.029-6.875-4.222-16.1-9.911-20.5-12.641-7.667-4.758-73.088-45.103-122.5-75.546-75.227-46.348-108.509-66.591-116.5-70.86-9.422-5.033-25.23-10.76-37.043-13.419-7.967-1.794-40.076-2.843-47.957-1.567m473.5 305.564c-5.775.685-11.625 1.491-13 1.792-1.375.3-5.2 1.088-8.5 1.749-7.914 1.587-27.103 7.461-36.5 11.174-38.797 15.33-75.171 44.925-98.829 80.41-11.24 16.86-21.329 38.407-26.167 55.888-2.443 8.825-3.85 14.608-4.866 20-.621 3.3-1.653 8.475-2.292 11.5-.846 4.008-1.345 59.624-1.837 205-.618 182.331-.824 200.361-2.399 209.5-1.629 9.459-4.196 22.506-6.744 34.279-.628 2.903-.881 5.54-.561 5.859.596.596 455.986-279.084 472.195-290.001 17.547-11.819 36.335-33.412 46.291-53.203 3.956-7.863 9.527-23.924 11.597-33.434 4.848-22.272 3.572-48.26-3.506-71.387-6.907-22.572-18.055-40.93-35.316-58.158-12.705-12.681-16.829-15.485-79.066-53.756-7.15-4.397-15.7-9.654-19-11.684-3.3-2.029-8.925-5.504-12.5-7.722-53.826-33.397-67.199-40.611-88.616-47.8-29.343-9.85-61.599-13.421-90.384-10.006m-1066.25 1048.256c3.988.189 10.513.189 14.5 0 3.988-.19.725-.346-7.25-.346s-11.238.156-7.25.346"
      fillRule="evenodd"
    />
  </svg>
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
          {['insights', 'statistics', 'settings', 'usage', 'rules', 'traces'].includes(
            currentNav.slug
          ) ? (
            <div
              className={cn(
                'bg-background',
                !['statistics', 'usage'].includes(currentNav.slug) && 'bg-page-background',
                !['statistics', 'usage', 'settings'].includes(currentNav.slug) && 'p-4',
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
