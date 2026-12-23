import React, { useEffect, useMemo, useState } from 'react';
import { useInspectr } from '../context/InspectrContext.jsx';
import { mergeFeatureConfig } from '../utils/featureConfig.js';
import { InspectrTheme } from './ui/theme.jsx';
import InspectrApp from './InspectrApp.jsx';
import RequestDetailsPanel from './operations/RequestDetailsPanel.jsx';
import TracingApp from './tracing/TracingApp.jsx';
import StatisticsApp from './StatisticsApp.jsx';
import InspectrDashboardsApp from './dashboards/builder/InspectrDashboardsApp.jsx';
import AnalyticsApp from './analytics/AnalyticsApp.jsx';
import RulesApp from './RulesApp.jsx';
import SettingsApp from './SettingsApp.jsx';

const DEFAULT_MODULE_ORDER = Object.freeze([
  'history',
  'detail',
  'trace',
  'statistics',
  'dashboards',
  'analytics',
  'rules',
  'settings'
]);

const MODULE_LABELS = Object.freeze({
  history: 'History',
  detail: 'Detail',
  trace: 'Trace',
  statistics: 'Statistics',
  dashboards: 'Dashboards',
  analytics: 'Analytics',
  rules: 'Rules',
  settings: 'Settings'
});

const classNames = (...values) => values.filter(Boolean).join(' ');

export function InspectrHistoryModule({ route }) {
  return <InspectrApp route={route || { slug: 'inspectr' }} />;
}

export function InspectrDetailModule({ operation, currentTab, setCurrentTab }) {
  const [tab, setTab] = useState(currentTab || 'request');
  const resolvedCurrentTab = currentTab || tab;
  const resolvedSetCurrentTab = setCurrentTab || setTab;
  return (
    <RequestDetailsPanel
      operation={operation || null}
      currentTab={resolvedCurrentTab}
      setCurrentTab={resolvedSetCurrentTab}
    />
  );
}

export function InspectrTraceModule({ route }) {
  return <TracingApp route={route || { slug: 'traces' }} />;
}

export function InspectrStatisticsModule({ route }) {
  return <StatisticsApp route={route || { slug: 'statistics' }} />;
}

export function InspectrDashboardsModule({ route, onNavigate, useHashLinks }) {
  return (
    <InspectrDashboardsApp
      route={route || { slug: 'dashboards' }}
      onNavigate={onNavigate}
      useHashLinks={useHashLinks}
    />
  );
}

export function InspectrAnalyticsModule({ route, onRouteChange, onOpenDashboard }) {
  const [localRoute, setLocalRoute] = useState({ slug: 'analytics' });
  return (
    <AnalyticsApp
      route={route || localRoute}
      onRouteChange={onRouteChange || (route ? undefined : setLocalRoute)}
      onOpenDashboard={onOpenDashboard}
    />
  );
}

export function InspectrRulesModule({ route }) {
  return <RulesApp route={route || { slug: 'rules' }} />;
}

export function InspectrSettingsModule({ route }) {
  return <SettingsApp route={route || { slug: 'settings' }} />;
}

const MODULE_COMPONENTS = Object.freeze({
  history: InspectrHistoryModule,
  detail: InspectrDetailModule,
  trace: InspectrTraceModule,
  statistics: InspectrStatisticsModule,
  dashboards: InspectrDashboardsModule,
  analytics: InspectrAnalyticsModule,
  rules: InspectrRulesModule,
  settings: InspectrSettingsModule
});

const normalizeModuleKey = (moduleKey, fallbackKey) => {
  if (moduleKey && MODULE_COMPONENTS[moduleKey]) return moduleKey;
  return fallbackKey;
};

const mergeEmbeddedFeatureConfig = (contextConfig, localConfig) => {
  const contextMerged = mergeFeatureConfig(contextConfig);
  if (!localConfig) return contextMerged;
  return {
    modules: {
      ...contextMerged.modules,
      ...(localConfig.modules && typeof localConfig.modules === 'object' ? localConfig.modules : {})
    },
    actions: {
      ...contextMerged.actions,
      ...(localConfig.actions && typeof localConfig.actions === 'object' ? localConfig.actions : {})
    }
  };
};

export default function InspectrEmbeddedApp({
  className = '',
  style,
  featureConfig,
  themeConfig,
  theme = 'system',
  moduleOrder = DEFAULT_MODULE_ORDER,
  defaultModule = 'history',
  activeModule,
  onModuleChange,
  showModuleTabs = true,
  moduleProps = {}
}) {
  const context = useInspectr();
  const effectiveFeatureConfig = useMemo(
    () => mergeEmbeddedFeatureConfig(context?.featureConfig, featureConfig),
    [context?.featureConfig, featureConfig]
  );
  // Contract: local prop themeConfig fully overrides provider themeConfig.
  const effectiveThemeConfig = themeConfig || context?.themeConfig;

  const visibleModules = useMemo(() => {
    return moduleOrder.filter((key) => {
      if (!MODULE_COMPONENTS[key]) return false;
      return effectiveFeatureConfig.modules[key] !== false;
    });
  }, [moduleOrder, effectiveFeatureConfig.modules]);

  const fallbackModule = normalizeModuleKey(defaultModule, 'history');
  const initialModule = visibleModules.includes(fallbackModule)
    ? fallbackModule
    : visibleModules[0];
  const [internalModule, setInternalModule] = useState(() => initialModule);
  const [dashboardRoute, setDashboardRoute] = useState(null);
  const navigateDashboard = (id) => {
    if (!moduleProps.dashboards?.route)
      setDashboardRoute({ slug: 'dashboards', operationId: id || null });
    if (moduleProps.dashboards?.onNavigate) moduleProps.dashboards.onNavigate(id);
    else window.location.hash = id ? `dashboards/${encodeURIComponent(id)}` : 'dashboards';
  };
  useEffect(() => {
    if (moduleProps.dashboards?.route || moduleProps.dashboards?.onNavigate) return undefined;
    const syncDashboardHash = () => {
      const match = window.location.hash.match(/^#dashboards(?:\/([^/?]+))?$/);
      if (!match) return;
      let id = match[1] || null;
      try {
        if (id) id = decodeURIComponent(id);
      } catch {
        return;
      }
      setDashboardRoute({ slug: 'dashboards', operationId: id });
    };
    window.addEventListener('hashchange', syncDashboardHash);
    return () => window.removeEventListener('hashchange', syncDashboardHash);
  }, [moduleProps.dashboards?.route, moduleProps.dashboards?.onNavigate]);

  useEffect(() => {
    if (activeModule != null) return;
    if (visibleModules.includes(internalModule)) return;
    setInternalModule(initialModule);
  }, [activeModule, visibleModules, internalModule, initialModule]);

  if (visibleModules.length === 0) {
    return (
      <InspectrTheme
        theme={theme}
        className={classNames('inspectr-embedded-root', className)}
        themeConfig={effectiveThemeConfig}
        style={style}
      >
        <div className="rounded-sm border border-border bg-surface-muted px-4 py-3 text-sm text-muted-foreground">
          No embedded modules are enabled.
        </div>
      </InspectrTheme>
    );
  }

  const selectedVisibleModule =
    visibleModules.includes(activeModule) && activeModule
      ? activeModule
      : visibleModules.includes(internalModule)
        ? internalModule
        : initialModule;
  const selectedModule = normalizeModuleKey(selectedVisibleModule, initialModule);
  const ActiveModuleComponent =
    MODULE_COMPONENTS[selectedModule] || MODULE_COMPONENTS[initialModule];

  const handleModuleChange = (nextModule, nextDashboardRoute = null) => {
    if (!nextModule) return;
    if (nextModule === selectedModule) {
      if (
        nextModule === 'dashboards' &&
        (dashboardRoute || moduleProps.dashboards?.route)?.operationId
      ) {
        navigateDashboard(null);
      }
      return;
    }
    if (!moduleProps.dashboards?.route) setDashboardRoute(nextDashboardRoute);
    if (activeModule == null) {
      setInternalModule(nextModule);
    }
    onModuleChange?.(nextModule);
  };

  if (!ActiveModuleComponent) return null;

  return (
    <InspectrTheme
      theme={theme}
      className={classNames('inspectr-embedded-root', className)}
      themeConfig={effectiveThemeConfig}
      style={style}
    >
      {showModuleTabs && visibleModules.length > 1 ? (
        <div className="inspectr-embedded-tabs mb-3 flex flex-wrap gap-2 pb-2" role="tablist">
          {visibleModules.map((moduleKey) => (
            <button
              key={moduleKey}
              type="button"
              onClick={() => handleModuleChange(moduleKey)}
              role="tab"
              aria-selected={selectedModule === moduleKey}
              data-active={selectedModule === moduleKey ? 'true' : 'false'}
              className="inspectr-embedded-tab rounded-sm px-3 py-1.5 text-sm"
            >
              {MODULE_LABELS[moduleKey] || moduleKey}
            </button>
          ))}
        </div>
      ) : null}
      <ActiveModuleComponent
        {...(moduleProps[selectedModule] || {})}
        {...(selectedModule === 'dashboards'
          ? {
              route: moduleProps.dashboards?.route || dashboardRoute || { slug: 'dashboards' },
              useHashLinks: !moduleProps.dashboards?.onNavigate,
              onNavigate: navigateDashboard
            }
          : {})}
        {...(selectedModule === 'analytics' && visibleModules.includes('dashboards')
          ? {
              onOpenDashboard: (id) => {
                handleModuleChange('dashboards', { slug: 'dashboards', operationId: id || null });
                navigateDashboard(id || null);
              }
            }
          : {})}
      />
    </InspectrTheme>
  );
}
