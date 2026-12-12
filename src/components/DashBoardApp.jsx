// src/components/DashBoardApp.jsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Select,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup
} from './ui/select';
import { Button } from './ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
import ConfigurationDialog from './ui/configuration-dialog';
import { RiRestartLine, RiDeleteBinLine } from '@remixicon/react';
import StatisticsContent from './dashboards/StatisticsContent.jsx';
import { StatisticsSection } from './dashboards/StatisticsPanel.jsx';
import StatisticsTagSelect from './dashboards/StatisticsTagSelect.jsx';
import InsightsRangeControls from './insights/InsightsRangeControls.jsx';
import { localDateTimeFields } from './insights/insightsUtils.js';
import '../styles/statistics.css';
import { useInspectr } from '../context/InspectrContext';

import DashBoardLineChart from './dashboards/DashBoardLineChart.jsx';
import TagPill from './TagPill.jsx';
import { getStartOfDay, getEndOfDay, findPresetByLabel } from '../utils/timeRange.js';
import useFeaturePreview from '../hooks/useFeaturePreview.jsx';
import DashBoardMcpSummary from './dashboards/DashBoardMcpSummary.jsx';
import DashBoardMcpBarList from './dashboards/DashBoardMcpBarList.jsx';

// Helper: Format date for range display
function formatDateForDisplay(dateString) {
  const date = new Date(dateString);
  return date.toLocaleString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}

// Helper: Format date for chart display
function formatDateForChart(dateString) {
  const date = new Date(dateString);
  return date.toLocaleString('en-GB', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}

function formatIntervalData(intervals) {
  if (!Array.isArray(intervals)) return [];

  return intervals.map((item) => {
    const mapped = {
      ...item,
      date: formatDateForChart(item.date)
    };

    if (item.median_response_time != null) mapped.p50 = item.median_response_time;
    if (item.p90_response_time != null) mapped.p90 = item.p90_response_time;
    if (item.p95_response_time != null) mapped.p95 = item.p95_response_time;
    if (item.p99_response_time != null) mapped.p99 = item.p99_response_time;

    return mapped;
  });
}

function buildGroupTotals(rows) {
  const totals = {};
  if (!Array.isArray(rows)) return totals;

  rows.forEach((item) => {
    const series = item?.series;
    if (!series || typeof series !== 'object') return;
    Object.entries(series).forEach(([key, value]) => {
      const count = typeof value === 'number' ? value : value?.count;
      if (count == null) return;
      const numeric = Number(count);
      if (Number.isNaN(numeric)) return;
      totals[key] = (totals[key] ?? 0) + numeric;
    });
  });

  return totals;
}

const formatNumber = (value) => {
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return '0';
  return Intl.NumberFormat('us').format(numeric);
};

function DatasetLabel({ tag }) {
  return tag ? (
    <TagPill tag={tag} compact />
  ) : (
    <span className="statistics-caption">All operations</span>
  );
}

function buildMcpGroup(group, limit = 10) {
  if (!group || typeof group !== 'object') return [];

  return Object.entries(group)
    .map(([name, stats]) => {
      const count = Number(stats?.count ?? 0);
      const requestTokens = stats?.request_tokens == null ? null : Number(stats.request_tokens);
      const responseTokens = stats?.response_tokens == null ? null : Number(stats.response_tokens);
      const totalTokens =
        stats?.total_tokens != null
          ? Number(stats.total_tokens)
          : requestTokens != null && responseTokens != null
            ? requestTokens + responseTokens
            : null;

      return {
        name,
        count,
        totalTokens
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

function buildMcpSeriesData(buckets, limit = 5) {
  const rows = Array.isArray(buckets) ? buckets : [];
  if (!rows.length) {
    return { data: [], keys: [], topName: '', topCount: null };
  }

  const totals = new Map();
  rows.forEach((item) => {
    const series = item?.series;
    if (!series || typeof series !== 'object') return;
    Object.entries(series).forEach(([name, stats]) => {
      const count = Number(stats?.count ?? 0);
      totals.set(name, (totals.get(name) ?? 0) + count);
    });
  });

  const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
  const keys = sorted.map(([name]) => name);
  const topEntry = sorted[0];

  const data = rows.map((item) => {
    const row = {
      date: formatDateForChart(item.timestamp)
    };
    keys.forEach((key) => {
      row[key] = Number(item?.series?.[key]?.count ?? 0);
    });
    return row;
  });

  return { data, keys, topName: topEntry?.[0] || '', topCount: topEntry?.[1] ?? null };
}

function McpTrendCard(props) {
  return <DashBoardLineChart {...props} metricKey={props.keys || []} highlightVariant="summary" />;
}

function LoadingStatistics() {
  return (
    <div className="statistics-loading" role="status">
      <p className="statistics-state">Loading statistics…</p>
    </div>
  );
}

function StatisticsError({ message, onRetry, label = 'Retry statistics' }) {
  return (
    <div className="statistics-error">
      <p role="alert">{message}</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        {label}
      </Button>
    </div>
  );
}

function ComparisonColumn({ label, tag, stats, intervalData, loading, error }) {
  return (
    <section className="statistics-comparison" aria-label={label}>
      <header>
        <h2>{label}</h2>
        <DatasetLabel tag={tag} />
      </header>
      {loading && <LoadingStatistics />}
      {stats && (
        <div hidden={loading}>
          <StatisticsContent stats={stats} intervalData={intervalData} />
        </div>
      )}
      {!loading && !stats && (
        <p className="statistics-state">
          {error
            ? 'Dataset unavailable. Retry the comparison above.'
            : 'No data available for this selection.'}
        </p>
      )}
    </section>
  );
}

export default function DashBoardApp({ route }) {
  const { client } = useInspectr();

  // Deprecate old features
  useFeaturePreview('feat_statistics_compare', false, true);

  // Stats payload
  const [stats, setStats] = useState(null);
  const [primaryLoading, setPrimaryLoading] = useState(false);
  const [primaryError, setPrimaryError] = useState(null);
  const [group, setGroup] = useState('hour');
  const [availableTags, setAvailableTags] = useState([]);
  const [tagsLoading, setTagsLoading] = useState(false);
  const [tagsLoaded, setTagsLoaded] = useState(false);
  const [tagsError, setTagsError] = useState('');
  const [selectedTag, setSelectedTag] = useState(null);
  const [viewMode, setViewMode] = useState('overview');
  const [compareLeftTag, setCompareLeftTag] = useState(null);
  const [compareRightTag, setCompareRightTag] = useState(undefined);
  const [compareLeftStats, setCompareLeftStats] = useState(null);
  const [compareRightStats, setCompareRightStats] = useState(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState(null);
  const [mcpStats, setMcpStats] = useState(null);
  const [mcpBuckets, setMcpBuckets] = useState(null);
  const [mcpGroupedBuckets, setMcpGroupedBuckets] = useState({
    tool: null,
    prompt: null,
    resource: null
  });
  const [mcpLoading, setMcpLoading] = useState(false);
  const [mcpError, setMcpError] = useState(null);

  // Date range
  const today = new Date();
  // Set defaultStart to the start of Today and defaultEnd to the end of Today.
  const defaultStart = getStartOfDay(today);
  const defaultEnd = getEndOfDay(today);
  const [selectedRange, setSelectedRange] = useState('Today');
  const [start, setStart] = useState(defaultStart);
  const [end, setEnd] = useState(defaultEnd);

  // Custom date range
  const [showCustomDatePicker, setShowCustomDatePicker] = useState(false);
  const [customStartDate, setCustomStartDate] = useState(localDateTimeFields(today).date);
  const [customStartTime, setCustomStartTime] = useState('00:00');
  const [customEndDate, setCustomEndDate] = useState(localDateTimeFields(today).date);
  const [customEndTime, setCustomEndTime] = useState('23:59');

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState('');
  const [rangeError, setRangeError] = useState('');
  const clearErrorRef = useRef(null);
  const primaryRequest = useRef(0);
  const compareRequest = useRef(0);
  useEffect(
    () => () => {
      primaryRequest.current += 1;
      compareRequest.current += 1;
    },
    []
  );
  useEffect(() => {
    if (clearError) clearErrorRef.current?.focus();
  }, [clearError]);

  useEffect(() => {
    const params = route?.params || {};
    if (params.view === 'compare' || params.view === 'overview') setViewMode(params.view);
    const nextGroupRaw = params.interval || params.group || '';
    const groupLookup = {
      hourly: 'hour',
      daily: 'day',
      weekly: 'week',
      monthly: 'month'
    };
    const nextGroup = groupLookup[String(nextGroupRaw).toLowerCase()] || nextGroupRaw;
    if (['hour', 'day', 'week', 'month'].includes(nextGroup)) {
      setGroup(nextGroup);
    }

    const fromParam = params.from || params.start;
    const toParam = params.to || params.end;
    if (fromParam && toParam) {
      const fromDate = new Date(fromParam);
      const toDate = new Date(toParam);
      if (
        !Number.isNaN(fromDate.getTime()) &&
        !Number.isNaN(toDate.getTime()) &&
        fromDate < toDate
      ) {
        setStart(fromDate.toISOString());
        setEnd(toDate.toISOString());
        setSelectedRange('Custom');
        setCustomStartDate(localDateTimeFields(fromDate).date);
        setCustomEndDate(localDateTimeFields(toDate).date);
        setCustomStartTime(localDateTimeFields(fromDate).time);
        setCustomEndTime(localDateTimeFields(toDate).time);
        setShowCustomDatePicker(false);
        return;
      }
    }

    const presetLabel = params.range || params.preset;
    const preset = findPresetByLabel(presetLabel);
    if (preset) {
      setSelectedRange(preset.label);
      setStart(preset.start);
      setEnd(preset.end);
      setShowCustomDatePicker(false);
    }
  }, [route?.params]);

  const fetchStatsForTag = async (tag) => {
    const common = {
      from: start,
      to: end,
      interval: group,
      tag: tag || undefined
    };

    const [
      overview,
      buckets,
      byMethod,
      byStatus,
      byProtocol,
      topAll,
      topError,
      topFastest,
      topSlowest
    ] = await Promise.all([
      client.stats.getOverview(common),
      client.stats.getBuckets(common),
      client.stats.aggregateBy('method', { ...common, order: '-count', metrics: ['count'] }),
      client.stats.aggregateBy('status', { ...common, order: '-count', metrics: ['count'] }),
      client.stats.getBucketsGroup('protocol', { ...common }),
      client.stats.aggregateBy('path', {
        ...common,
        order: '-count',
        metrics: ['count'],
        limit: 10
      }),
      client.stats.aggregateBy('path', {
        ...common,
        statusClass: ['4xx', '5xx'],
        order: '-count',
        metrics: ['count'],
        limit: 10
      }),
      client.stats.aggregateBy('path', {
        ...common,
        order: '+p95_ms',
        metrics: ['count', 'p95_ms'],
        limit: 10
      }),
      client.stats.aggregateBy('path', {
        ...common,
        order: '-p95_ms',
        metrics: ['count', 'p95_ms'],
        limit: 10
      })
    ]);

    const overall = overview?.data ?? overview?.overall ?? overview ?? null;

    const by_interval = (buckets?.data ?? []).map((it) => {
      const series = it?.series ?? {};
      const twoXX = Number(series['2xx'] ?? 0);
      const threeXX = Number(series['3xx'] ?? 0);
      const fourXX = Number(series['4xx'] ?? 0);
      const fiveXX = Number(series['5xx'] ?? 0);

      const total_requests =
        (typeof it.requests === 'number' ? it.requests : it.total_requests) ??
        twoXX + threeXX + fourXX + fiveXX;

      const success = (typeof it.success === 'number' ? it.success : undefined) ?? twoXX + threeXX;

      const errors = (typeof it.errors === 'number' ? it.errors : undefined) ?? fourXX + fiveXX;

      return {
        date: it.timestamp || it.date,
        total_requests,
        success,
        errors,
        '2xx': twoXX,
        '3xx': threeXX,
        '4xx': fourXX,
        '5xx': fiveXX,
        average_response_time: it.avg_ms ?? it.average_response_time,
        min_response_time: it.min_ms ?? it.min_response_time,
        max_response_time: it.max_ms ?? it.max_response_time,
        median_response_time: it.p50_ms ?? it.median_response_time,
        p90_response_time: it.p90_ms ?? it.p90_response_time,
        p95_response_time: it.p95_ms ?? it.p95_response_time,
        p99_response_time: it.p99_ms ?? it.p99_response_time
      };
    });

    const totals = {
      method: Object.fromEntries((byMethod?.data?.rows ?? []).map((r) => [r.method, r.count])),
      status: Object.fromEntries(
        (byStatus?.data?.rows ?? []).map((r) => [String(r.status), r.count])
      ),
      protocol: buildGroupTotals(byProtocol?.data ?? byProtocol?.buckets ?? [])
    };

    const mapPaths = (rows) =>
      (rows ?? []).map((r) => ({
        path: r.path,
        count: r.count,
        p95_response_time: r.p95_ms ?? r.p95_response_time
      }));

    const top_endpoints = {
      all: mapPaths(topAll?.data?.rows),
      error: mapPaths(topError?.data?.rows),
      fastest: mapPaths(topFastest?.data?.rows),
      slowest: mapPaths(topSlowest?.data?.rows)
    };

    return {
      overall,
      by_interval,
      totals,
      top_endpoints
    };
  };

  const loadPrimaryStats = async () => {
    if (!client?.stats?.getOverview) return;
    const request = ++primaryRequest.current;
    const canLoadMcpOps = Boolean(client?.stats?.getMcpOperations);
    const canLoadMcpBuckets = Boolean(client?.stats?.getMcpBuckets);
    const shouldLoadMcp = canLoadMcpOps || canLoadMcpBuckets;
    setPrimaryLoading(true);
    setPrimaryError(null);
    if (shouldLoadMcp) {
      setMcpLoading(true);
      setMcpError(null);
      setMcpStats(null);
      setMcpBuckets(null);
      setMcpGroupedBuckets({ tool: null, prompt: null, resource: null });
    }
    try {
      const statsPromise = fetchStatsForTag(selectedTag);

      if (shouldLoadMcp) {
        const mcpRequests = [];
        if (canLoadMcpOps) {
          mcpRequests.push({
            key: 'ops',
            promise: client.stats.getMcpOperations({ from: start, to: end })
          });
        }
        if (canLoadMcpBuckets) {
          mcpRequests.push({
            key: 'buckets',
            promise: client.stats.getMcpBuckets({ from: start, to: end, interval: group })
          });
          mcpRequests.push({
            key: 'tool',
            promise: client.stats.getMcpBuckets({
              from: start,
              to: end,
              interval: group,
              group: 'tool'
            })
          });
          mcpRequests.push({
            key: 'prompt',
            promise: client.stats.getMcpBuckets({
              from: start,
              to: end,
              interval: group,
              group: 'prompt'
            })
          });
          mcpRequests.push({
            key: 'resource',
            promise: client.stats.getMcpBuckets({
              from: start,
              to: end,
              interval: group,
              group: 'resource'
            })
          });
        }

        (async () => {
          const settled = await Promise.allSettled(mcpRequests.map((req) => req.promise));
          if (request !== primaryRequest.current) return;
          const grouped = { tool: null, prompt: null, resource: null };
          let hasGrouped = false;

          settled.forEach((result, index) => {
            const key = mcpRequests[index]?.key;
            if (result.status === 'fulfilled') {
              if (key === 'ops') setMcpStats(result.value);
              if (key === 'buckets') setMcpBuckets(result.value);
              if (key === 'tool') {
                grouped.tool = result.value;
                hasGrouped = true;
              }
              if (key === 'prompt') {
                grouped.prompt = result.value;
                hasGrouped = true;
              }
              if (key === 'resource') {
                grouped.resource = result.value;
                hasGrouped = true;
              }
            } else if (result.reason) {
              console.error(result.reason);
              setMcpError(
                (prev) => prev || result.reason?.message || 'Failed to load MCP statistics'
              );
            }
          });

          if (hasGrouped) {
            setMcpGroupedBuckets(grouped);
          }

          setMcpLoading(false);
        })();
      }

      const statsResult = await statsPromise;
      if (request === primaryRequest.current) setStats(statsResult);
    } catch (err) {
      console.error(err);
      if (request === primaryRequest.current)
        setPrimaryError(err?.message || 'Failed to load statistics');
    } finally {
      if (request === primaryRequest.current) setPrimaryLoading(false);
    }
  };

  const loadCompareStats = async () => {
    if (!client?.stats?.getOverview) return;
    if (compareRightTag === undefined) return;

    const request = ++compareRequest.current;
    setCompareLoading(true);
    setCompareError(null);
    try {
      const leftPromise = fetchStatsForTag(compareLeftTag).then((left) => {
        if (request === compareRequest.current) setCompareLeftStats(left);
        return left;
      });
      const rightPromise = fetchStatsForTag(compareRightTag).then((right) => {
        if (request === compareRequest.current) setCompareRightStats(right);
        return right;
      });

      const [leftResult, rightResult] = await Promise.allSettled([leftPromise, rightPromise]);
      const firstError =
        leftResult.status === 'rejected'
          ? leftResult.reason
          : rightResult.status === 'rejected'
            ? rightResult.reason
            : null;
      if (request === compareRequest.current) {
        if (leftResult.status === 'rejected') setCompareLeftStats(null);
        if (rightResult.status === 'rejected') setCompareRightStats(null);
      }
      if (firstError && request === compareRequest.current) {
        console.error(firstError);
        setCompareError(firstError?.message || 'Failed to load comparison data');
      }
    } finally {
      if (request === compareRequest.current) setCompareLoading(false);
    }
  };

  const handleRefresh = () => {
    if (viewMode === 'compare') {
      return loadCompareStats();
    }
    return loadPrimaryStats();
  };

  // Clear all operation stats.
  const clearStats = async () => {
    if (clearing || !client?.stats?.deleteOperations) return;
    setClearing(true);
    setClearError('');
    try {
      await client.stats.deleteOperations();
      await loadPrimaryStats();
      if (viewMode === 'compare') await loadCompareStats();
      setIsDialogOpen(false);
    } catch (err) {
      setClearError(err?.message || 'Unable to clear statistics. Try again.');
    } finally {
      setClearing(false);
    }
  };

  // Trigger fetching of statistics on dependency changes
  useEffect(() => {
    loadPrimaryStats();
  }, [client, group, start, end, selectedTag]);

  useEffect(() => {
    if (viewMode !== 'compare') return;
    loadCompareStats();
  }, [client, viewMode, group, start, end, compareLeftTag, compareRightTag]);

  useEffect(() => {
    if (!client?.operations?.listTags) return;
    let cancelled = false;
    (async () => {
      try {
        setTagsLoading(true);
        setTagsLoaded(false);
        setTagsError('');
        const response = await client.operations.listTags();
        if (cancelled) return;
        const list = Array.isArray(response?.tags) ? [...response.tags] : [];
        list.sort((a, b) => a.localeCompare(b));
        setAvailableTags(list);
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to load tags', err);
        setAvailableTags([]);
        setTagsError(err?.message || 'Failed to load tags');
      } finally {
        if (!cancelled) {
          setTagsLoading(false);
          setTagsLoaded(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client]);

  useEffect(() => {
    if (!selectedTag) return;
    if (!availableTags.includes(selectedTag)) {
      setSelectedTag(null);
    }
  }, [availableTags, selectedTag]);

  useEffect(() => {
    if (!compareLeftTag) return;
    if (!availableTags.includes(compareLeftTag)) {
      setCompareLeftTag(null);
    }
  }, [availableTags, compareLeftTag]);

  useEffect(() => {
    if (compareRightTag === undefined) return;
    if (compareRightTag === null) return;
    if (!availableTags.includes(compareRightTag)) {
      const fallback = availableTags.find((tag) => tag !== compareLeftTag) ?? null;
      setCompareRightTag(fallback);
    }
  }, [availableTags, compareLeftTag, compareRightTag]);

  useEffect(() => {
    if (compareRightTag !== undefined || !tagsLoaded) return;
    if (availableTags.length === 0) {
      setCompareRightTag(null);
      return;
    }
    const fallback = availableTags.find((tag) => tag !== compareLeftTag) ?? availableTags[0];
    setCompareRightTag(fallback ?? null);
  }, [availableTags, compareLeftTag, compareRightTag, tagsLoaded]);

  // Format dates in by_interval data for chart display
  const formattedIntervalData = useMemo(
    () => formatIntervalData(stats?.by_interval),
    [stats?.by_interval]
  );
  const mcpData = mcpStats?.data ?? null;
  const mcpTrendData = useMemo(() => {
    const rows = Array.isArray(mcpBuckets?.data) ? mcpBuckets.data : [];
    return rows.map((item) => ({
      date: formatDateForChart(item.timestamp),
      mcp_count: item.count ?? null,
      mcp_request_tokens: item.request_tokens ?? null,
      mcp_response_tokens: item.response_tokens ?? null,
      mcp_total_tokens:
        item.total_tokens != null
          ? item.total_tokens
          : item.request_tokens != null && item.response_tokens != null
            ? item.request_tokens + item.response_tokens
            : null
    }));
  }, [mcpBuckets]);
  const mcpToolTrend = useMemo(
    () => buildMcpSeriesData(mcpGroupedBuckets.tool?.data),
    [mcpGroupedBuckets.tool]
  );
  const mcpPromptTrend = useMemo(
    () => buildMcpSeriesData(mcpGroupedBuckets.prompt?.data),
    [mcpGroupedBuckets.prompt]
  );
  const mcpResourceTrend = useMemo(
    () => buildMcpSeriesData(mcpGroupedBuckets.resource?.data),
    [mcpGroupedBuckets.resource]
  );
  const hasMcpUsage = useMemo(() => {
    const totalCount = Number(mcpData?.total?.count ?? 0);
    const groupTotals =
      mcpToolTrend.keys.length || mcpPromptTrend.keys.length || mcpResourceTrend.keys.length;
    const trendPoints = mcpTrendData.length > 0;
    return totalCount > 0 || groupTotals || trendPoints;
  }, [mcpData, mcpToolTrend, mcpPromptTrend, mcpResourceTrend, mcpTrendData]);
  const mcpGroups = useMemo(
    () => ({
      byTool: buildMcpGroup(mcpData?.by_tool),
      byResource: buildMcpGroup(mcpData?.by_resource),
      byPrompt: buildMcpGroup(mcpData?.by_prompt),
      byMethod: buildMcpGroup(mcpData?.by_method),
      byCategory: buildMcpGroup(mcpData?.by_category),
      bySession: buildMcpGroup(mcpData?.by_session)
    }),
    [mcpData]
  );
  const compareLeftIntervalData = useMemo(
    () => formatIntervalData(compareLeftStats?.by_interval),
    [compareLeftStats?.by_interval]
  );
  const compareRightIntervalData = useMemo(
    () => formatIntervalData(compareRightStats?.by_interval),
    [compareRightStats?.by_interval]
  );

  const tabIndex = viewMode === 'compare' ? 1 : 0;
  const currentLoading = viewMode === 'compare' ? compareLoading : primaryLoading;
  const normalizedRightTag = compareRightTag === undefined ? null : compareRightTag;

  const handleTabChange = (index) => {
    setViewMode(index === 1 ? 'compare' : 'overview');
  };

  // Update start and end when a date range button is clicked.
  const handleDateRangeSelect = (item) => {
    setSelectedRange(item.label);
    setStart(item.start);
    setEnd(item.end);
    setShowCustomDatePicker(false);
  };

  // Toggle custom date picker visibility
  const handleCustomDateClick = () => {
    const from = localDateTimeFields(start);
    const to = localDateTimeFields(end);
    setCustomStartDate(from.date);
    setCustomStartTime(from.time);
    setCustomEndDate(to.date);
    setCustomEndTime(to.time);
    setRangeError('');
    setShowCustomDatePicker(true);
  };
  const handleApplyCustomDate = () => {
    const from = new Date(`${customStartDate}T${customStartTime}:00`);
    const to = new Date(`${customEndDate}T${customEndTime}:00`);
    if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime())) {
      setRangeError('Enter a valid start and end date.');
      return;
    }
    if (from >= to) {
      setRangeError('Start must be before end.');
      return;
    }
    setStart(from.toISOString());
    setEnd(to.toISOString());
    setSelectedRange('Custom');
    setShowCustomDatePicker(false);
    setRangeError('');
  };
  const changeRange = (key, value) => {
    ({
      startDate: setCustomStartDate,
      startTime: setCustomStartTime,
      endDate: setCustomEndDate,
      endTime: setCustomEndTime
    })[key](value);
    setRangeError('');
  };
  const available = Boolean(client?.stats?.getOverview);
  const mcpAvailable = Boolean(client?.stats?.getMcpOperations || client?.stats?.getMcpBuckets);

  return (
    <section className="statistics-shell" aria-label="Statistics">
      <div className="statistics-page-header">
        <div>
          <h1>Statistics</h1>
          <p>Traffic, latency and outcomes across captured operations.</p>
        </div>
        <p className="statistics-range-label">
          {formatDateForDisplay(start)} · {formatDateForDisplay(end)}
        </p>
      </div>
      <Tabs
        className="statistics-tabs"
        value={String(tabIndex)}
        onValueChange={(value) => handleTabChange(Number(value))}
      >
        <div className="statistics-toolbar statistics-primary-toolbar">
          <div className="statistics-filters">
            <TabsList>
              <TabsTrigger value="0">Overview</TabsTrigger>
              <TabsTrigger value="1">Compare</TabsTrigger>
            </TabsList>
            {viewMode === 'overview' && (
              <StatisticsTagSelect
                label="Filter statistics by tag"
                tags={availableTags}
                value={selectedTag}
                onChange={setSelectedTag}
                loading={tagsLoading}
              />
            )}
          </div>
          <div className="statistics-actions" role="group" aria-label="Statistics controls">
            <InsightsRangeControls
              selectedRange={selectedRange}
              onSelect={handleDateRangeSelect}
              onCustomClick={handleCustomDateClick}
              open={showCustomDatePicker}
              onClose={() => setShowCustomDatePicker(false)}
              onApply={handleApplyCustomDate}
              values={{
                startDate: customStartDate,
                startTime: customStartTime,
                endDate: customEndDate,
                endTime: customEndTime
              }}
              onChange={changeRange}
              error={rangeError}
            />
            <div className="statistics-interval">
              <Select value={group} onValueChange={setGroup}>
                <SelectTrigger aria-label="Statistics interval">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="hour">Hourly</SelectItem>
                    <SelectItem value="day">Daily</SelectItem>
                    <SelectItem value="week">Weekly</SelectItem>
                    <SelectItem value="month">Monthly</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={currentLoading || !available}
            >
              <RiRestartLine data-icon="inline-start" />
              {currentLoading ? 'Updating…' : 'Refresh'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Clear all operation stats"
              onClick={() => {
                setClearError('');
                setIsDialogOpen(true);
              }}
              disabled={currentLoading || clearing || !client?.stats?.deleteOperations}
            >
              <RiDeleteBinLine />
            </Button>
          </div>
        </div>
        {tagsError && (
          <p role="alert" className="statistics-caption">
            Tag filter unavailable: {tagsError}
          </p>
        )}
        {viewMode === 'compare' && (
          <div className="statistics-comparison-controls">
            <StatisticsTagSelect
              label="Dataset A"
              visibleLabel
              tags={availableTags}
              value={compareLeftTag}
              onChange={setCompareLeftTag}
              loading={tagsLoading}
            />
            <StatisticsTagSelect
              label="Dataset B"
              visibleLabel
              tags={availableTags}
              value={normalizedRightTag}
              onChange={setCompareRightTag}
              loading={tagsLoading}
            />
          </div>
        )}
        <TabsContent value="0">
          {!available ? (
            <p className="statistics-state">Statistics are unavailable for this connection.</p>
          ) : primaryError ? (
            <StatisticsError message={primaryError} onRetry={loadPrimaryStats} />
          ) : (
            <>
              {(primaryLoading || !stats) && <LoadingStatistics />}
              {stats && (
                <div hidden={primaryLoading}>
                  {stats.overall?.total_requests === 0 && (
                    <p className="statistics-caption" role="status">
                      No operations in this range. Try a different date range or tag.
                    </p>
                  )}
                  <StatisticsContent stats={stats} intervalData={formattedIntervalData} />
                </div>
              )}
            </>
          )}
          {available && mcpAvailable && (
            <section className="statistics-section" aria-label="MCP statistics">
              <header>
                <h2>MCP usage</h2>
                <p>MCP requests and tokens across all operations in this time range.</p>
              </header>
              {mcpLoading ? (
                <p className="statistics-state" role="status">
                  Loading MCP statistics…
                </p>
              ) : mcpError ? (
                <StatisticsError
                  message={mcpError}
                  onRetry={loadPrimaryStats}
                  label="Retry MCP statistics"
                />
              ) : hasMcpUsage ? (
                <div className="statistics-content">
                  <DashBoardMcpSummary total={mcpData?.total} />
                  <StatisticsSection
                    title="MCP traffic and tokens"
                    description="Requests and tokens use separate scales."
                  >
                    <McpTrendCard title="MCP requests" data={mcpTrendData} keys={['mcp_count']} />
                    <McpTrendCard
                      title="MCP tokens"
                      data={mcpTrendData}
                      keys={['mcp_request_tokens', 'mcp_response_tokens']}
                    />
                  </StatisticsSection>
                  <StatisticsSection title="MCP activity" columns={3}>
                    <McpTrendCard
                      title="Tools over time"
                      data={mcpToolTrend.data}
                      keys={mcpToolTrend.keys}
                      highlightLabel="Top tool"
                      highlightValue={mcpToolTrend.topName}
                      highlightCount={mcpToolTrend.topCount}
                    />
                    <McpTrendCard
                      title="Resources over time"
                      data={mcpResourceTrend.data}
                      keys={mcpResourceTrend.keys}
                      highlightLabel="Top resource"
                      highlightValue={mcpResourceTrend.topName}
                      highlightCount={mcpResourceTrend.topCount}
                    />
                    <McpTrendCard
                      title="Prompts over time"
                      data={mcpPromptTrend.data}
                      keys={mcpPromptTrend.keys}
                      highlightLabel="Top prompt"
                      highlightValue={mcpPromptTrend.topName}
                      highlightCount={mcpPromptTrend.topCount}
                    />
                  </StatisticsSection>
                  <StatisticsSection title="MCP breakdown">
                    <DashBoardMcpBarList title="By tool" items={mcpGroups.byTool} />
                    <DashBoardMcpBarList title="By resource" items={mcpGroups.byResource} />
                    <DashBoardMcpBarList title="By prompt" items={mcpGroups.byPrompt} />
                    <DashBoardMcpBarList title="By method" items={mcpGroups.byMethod} />
                    <DashBoardMcpBarList title="By category" items={mcpGroups.byCategory} />
                    <DashBoardMcpBarList title="By session" items={mcpGroups.bySession} />
                  </StatisticsSection>
                </div>
              ) : (
                <p className="statistics-state">
                  {mcpData?.total?.count != null || Array.isArray(mcpBuckets?.data)
                    ? 'No MCP usage in this range.'
                    : 'MCP usage metrics unavailable for this range.'}
                </p>
              )}
            </section>
          )}
        </TabsContent>
        <TabsContent value="1">
          {!available ? (
            <p className="statistics-state">Statistics are unavailable for this connection.</p>
          ) : (
            <>
              {compareError && (
                <StatisticsError
                  message={compareError}
                  onRetry={loadCompareStats}
                  label="Retry comparison"
                />
              )}
              <div className="statistics-compare-grid">
                <ComparisonColumn
                  label="Dataset A"
                  tag={compareLeftTag}
                  stats={compareLeftStats}
                  intervalData={compareLeftIntervalData}
                  loading={compareLoading}
                  error={compareError}
                />
                <ComparisonColumn
                  label="Dataset B"
                  tag={normalizedRightTag}
                  stats={compareRightStats}
                  intervalData={compareRightIntervalData}
                  loading={compareLoading}
                  error={compareError}
                />
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>
      <ConfigurationDialog
        open={isDialogOpen}
        onClose={() => {
          if (!clearing) setIsDialogOpen(false);
        }}
        title="Clear all operation stats?"
        description="This removes all stored operation statistics and cannot be undone."
        size="compact"
        busy={clearing}
        dismissible={!clearing}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsDialogOpen(false)}
              disabled={clearing}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={clearStats}
              disabled={clearing}
            >
              {clearing ? 'Clearing…' : 'Clear statistics'}
            </Button>
          </>
        }
      >
        <p>Clear statistics for all operations, including every tag and date range.</p>
        {clearError && (
          <p role="alert" ref={clearErrorRef} tabIndex={-1} className="statistics-clear-error">
            {clearError}
          </p>
        )}
      </ConfigurationDialog>
    </section>
  );
}
