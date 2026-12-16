import { OPERATION_REPLAY_EVENT } from '../../utils/operationSync.js';
import { fetchCompleteTrace } from './traceQuery.js';
// src/components/tracing/useTraceExplorer.js

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInspectr } from '../../context/InspectrContext.jsx';
import {
  buildTimelineBounds,
  computeTraceDuration,
  formatTraceLabel,
  normalizeTraceOperation
} from './traceUtils.js';
import {
  getOperationStreamOperationId,
  isTerminalOperationStreamEvent,
  shouldRefreshTraceFromOperationStream
} from './traceStream.js';

const DEFAULT_LIMIT = 200;
const STREAM_REFRESH_DEBOUNCE_MS = 250;
const toId = (value) => (value == null ? null : String(value));

export const useTraceExplorer = ({
  initialTraceId = null,
  initialOperationId = null,
  onTraceChange,
  onOperationChange,
  isActive = true,
  loadAllOperations = false,
  listLimit = DEFAULT_LIMIT,
  detailLimit = DEFAULT_LIMIT
} = {}) => {
  const { client } = useInspectr();
  const supportsTraces = Boolean(client?.traces?.list && client?.traces?.get);

  const [traceList, setTraceList] = useState([]);
  const [traceListMeta, setTraceListMeta] = useState(null);
  const [isTraceListLoading, setIsTraceListLoading] = useState(false);
  const [traceListError, setTraceListError] = useState(null);

  const [selectedTraceId, setSelectedTraceId] = useState(toId(initialTraceId));

  const [traceDetail, setTraceDetail] = useState(null);
  const [traceDetailMeta, setTraceDetailMeta] = useState(null);
  const [traceOperations, setTraceOperations] = useState([]);
  const [isTraceDetailLoading, setIsTraceDetailLoading] = useState(false);
  const [traceDetailError, setTraceDetailError] = useState(null);
  const [traceDetailRefreshKey, setTraceDetailRefreshKey] = useState(0);
  const [traceDetailPage, setTraceDetailPage] = useState(1);
  const fetchPage = loadAllOperations ? 1 : traceDetailPage;

  const [traceListRefreshKey, setTraceListRefreshKey] = useState(0);

  const [selectedOperationId, setSelectedOperationId] = useState(toId(initialOperationId));

  const traceChangeCallbackRef = useRef(onTraceChange);
  const operationChangeCallbackRef = useRef(onOperationChange);
  const lastTraceNotificationRef = useRef(undefined);
  const lastOperationNotificationRef = useRef(undefined);
  const knownOperationIdsRef = useRef(new Set());
  const streamRefreshOperationIdsRef = useRef(new Set());
  const terminalRefreshOperationIdsRef = useRef(new Set());

  useEffect(() => {
    traceChangeCallbackRef.current = onTraceChange;
  }, [onTraceChange]);

  useEffect(() => {
    operationChangeCallbackRef.current = onOperationChange;
  }, [onOperationChange]);

  useEffect(() => {
    const nextTraceId = toId(initialTraceId);
    if (nextTraceId && nextTraceId !== selectedTraceId) {
      setSelectedTraceId(nextTraceId);
    }
  }, [initialTraceId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const nextOperationId = toId(initialOperationId);
    if (nextOperationId && nextOperationId !== selectedOperationId) {
      setSelectedOperationId(nextOperationId);
    }
  }, [initialOperationId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!supportsTraces || !isActive) return;

    let alive = true;
    setIsTraceListLoading(true);
    setTraceListError(null);

    client.traces
      .list({ limit: listLimit })
      .then((result) => {
        if (!alive) return;
        setTraceList(Array.isArray(result?.traces) ? result.traces : []);
        setTraceListMeta(result?.meta || null);
      })
      .catch((err) => {
        if (!alive) return;
        setTraceListError(err);
        setTraceList([]);
        setTraceListMeta(null);
      })
      .finally(() => {
        if (!alive) return;
        setIsTraceListLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [supportsTraces, client, listLimit, isActive, traceListRefreshKey]);

  useEffect(() => {
    if (!traceList.length) return;

    if (selectedTraceId) {
      return;
    }

    const initialExists =
      initialTraceId && traceList.some((trace) => trace.trace_id === initialTraceId);
    const fallbackTraceId = initialExists ? initialTraceId : (traceList[0]?.trace_id ?? null);

    if (fallbackTraceId && fallbackTraceId !== selectedTraceId) {
      setSelectedTraceId(fallbackTraceId);
    }
  }, [traceList, selectedTraceId, initialTraceId]);

  useEffect(() => {
    setTraceDetailPage(1);
    streamRefreshOperationIdsRef.current.clear();
    terminalRefreshOperationIdsRef.current.clear();
  }, [selectedTraceId]);

  useEffect(() => {
    if (!supportsTraces || !isActive || !selectedTraceId) {
      setTraceDetail(null);
      setTraceDetailMeta(null);
      setTraceOperations([]);
      setTraceDetailError(null);
      return;
    }

    let alive = true;
    setIsTraceDetailLoading(true);
    setTraceDetailError(null);

    const request = loadAllOperations
      ? fetchCompleteTrace(client, selectedTraceId, detailLimit)
      : client.traces.get(selectedTraceId, { page: fetchPage, limit: detailLimit });
    request
      .then((result) => {
        if (!alive) return;
        setTraceDetail(result?.trace || null);
        setTraceDetailMeta(result?.meta || null);
        setTraceOperations(Array.isArray(result?.operations) ? result.operations : []);
      })
      .catch((err) => {
        if (!alive) return;
        setTraceDetailError(err);
        setTraceDetail(null);
        setTraceDetailMeta(null);
        setTraceOperations([]);
      })
      .finally(() => {
        if (!alive) return;
        setIsTraceDetailLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [
    supportsTraces,
    client,
    selectedTraceId,
    detailLimit,
    isActive,
    traceDetailRefreshKey,
    fetchPage,
    loadAllOperations
  ]);

  const normalizedOperations = useMemo(() => {
    if (!Array.isArray(traceOperations)) return [];
    return traceOperations
      .map((operation, index) => normalizeTraceOperation(operation, index))
      .filter(Boolean)
      .sort((a, b) => {
        const aTime = Number.isFinite(a.timestampMs) ? a.timestampMs : 0;
        const bTime = Number.isFinite(b.timestampMs) ? b.timestampMs : 0;
        return aTime - bTime;
      });
  }, [traceOperations]);

  useEffect(() => {
    knownOperationIdsRef.current = new Set(
      normalizedOperations.map((operation) => toId(operation.id)).filter(Boolean)
    );
  }, [normalizedOperations]);

  useEffect(() => {
    if (!normalizedOperations.length) {
      // Don't clear selection while operations are loading
      return;
    }

    if (
      selectedOperationId &&
      normalizedOperations.some((operation) => toId(operation.id) === selectedOperationId)
    ) {
      return;
    }

    const initialExists =
      initialOperationId &&
      normalizedOperations.some((operation) => toId(operation.id) === toId(initialOperationId));
    const fallbackOperationId = toId(
      initialExists ? initialOperationId : normalizedOperations[0].id
    );

    if (fallbackOperationId !== selectedOperationId) {
      setSelectedOperationId(fallbackOperationId);
    }
  }, [normalizedOperations, selectedOperationId, initialOperationId]);

  const selectedOperation = useMemo(() => {
    if (!selectedOperationId) return null;
    return (
      normalizedOperations.find((operation) => toId(operation.id) === selectedOperationId) || null
    );
  }, [normalizedOperations, selectedOperationId]);

  const traceSummary = useMemo(() => {
    if (traceDetail) return traceDetail;
    return traceList.find((trace) => trace.trace_id === selectedTraceId) || null;
  }, [traceDetail, traceList, selectedTraceId]);

  const traceSources = traceSummary?.sources || traceDetail?.sources || [];
  const traceDurationMs = useMemo(
    () => computeTraceDuration(traceSummary, normalizedOperations),
    [traceSummary, normalizedOperations]
  );

  const timeline = useMemo(() => buildTimelineBounds(normalizedOperations), [normalizedOperations]);

  useEffect(() => {
    if (!isActive || typeof traceChangeCallbackRef.current !== 'function') return;
    if (lastTraceNotificationRef.current === selectedTraceId) return;
    lastTraceNotificationRef.current = selectedTraceId;
    traceChangeCallbackRef.current(selectedTraceId || null);
  }, [selectedTraceId, isActive]);

  useEffect(() => {
    if (!isActive || typeof operationChangeCallbackRef.current !== 'function') return;
    if (lastOperationNotificationRef.current === selectedOperationId) return;
    lastOperationNotificationRef.current = selectedOperationId;
    operationChangeCallbackRef.current(selectedOperationId || null);
  }, [selectedOperationId, isActive]);

  useEffect(() => {
    if (isActive) return;
    setIsTraceListLoading(false);
    setIsTraceDetailLoading(false);
  }, [isActive]);

  const selectTrace = (traceId) => {
    const nextTraceId = toId(traceId);
    if (!nextTraceId) {
      setSelectedTraceId(null);
      setSelectedOperationId(null);
      return;
    }
    if (nextTraceId !== selectedTraceId) {
      setSelectedOperationId(null);
    }
    setSelectedTraceId(nextTraceId);
  };

  const selectOperation = (operationId) => {
    setSelectedOperationId(toId(operationId));
  };

  const refreshTraceList = useCallback(() => setTraceListRefreshKey((value) => value + 1), []);
  const refreshTraceDetail = useCallback(() => setTraceDetailRefreshKey((value) => value + 1), []);

  useEffect(() => {
    if (!supportsTraces || !isActive || !selectedTraceId) return;
    if (typeof window === 'undefined') return;

    let refreshTimer = null;

    const scheduleRefresh = () => {
      if (refreshTimer) {
        clearTimeout(refreshTimer);
      }
      refreshTimer = setTimeout(() => {
        refreshTraceDetail();
        refreshTimer = null;
      }, STREAM_REFRESH_DEBOUNCE_MS);
    };

    const handleOperationStreamUpdate = (event) => {
      const streamDetail = event?.detail || {};
      const operationId = getOperationStreamOperationId(streamDetail);
      const isTerminalEvent = isTerminalOperationStreamEvent(streamDetail.eventType);

      if (
        !shouldRefreshTraceFromOperationStream(selectedTraceId, streamDetail.payload, {
          operationId,
          eventType: streamDetail.eventType,
          knownOperationIds: knownOperationIdsRef.current
        })
      ) {
        return;
      }

      if (isTerminalEvent) {
        if (terminalRefreshOperationIdsRef.current.has(operationId)) return;
        terminalRefreshOperationIdsRef.current.add(operationId);
      } else {
        if (streamRefreshOperationIdsRef.current.has(operationId)) return;
        streamRefreshOperationIdsRef.current.add(operationId);
      }

      scheduleRefresh();
    };

    window.addEventListener('inspectr:operation-stream-update', handleOperationStreamUpdate);
    window.addEventListener(OPERATION_REPLAY_EVENT, scheduleRefresh);
    return () => {
      window.removeEventListener('inspectr:operation-stream-update', handleOperationStreamUpdate);
      window.removeEventListener(OPERATION_REPLAY_EVENT, scheduleRefresh);
      if (refreshTimer) {
        clearTimeout(refreshTimer);
      }
    };
  }, [supportsTraces, isActive, selectedTraceId, refreshTraceDetail]);

  return {
    supportsTraces,
    traceList,
    traceListMeta,
    isTraceListLoading,
    traceListError,
    traceDetail,
    traceDetailMeta,
    traceDetailError,
    isTraceDetailLoading,
    selectedTraceId,
    setSelectedTraceId: selectTrace,
    traceSummary,
    traceSources,
    traceDurationMs,
    normalizedOperations,
    timeline,
    selectedOperationId,
    setSelectedOperationId: selectOperation,
    selectedOperation,
    refreshTraceList,
    refreshTraceDetail,
    traceDetailPage,
    setTraceDetailPage
  };
};

export const ensureTraceViewIndex = (traceList, traceId, fallbackIndex = 0) => {
  if (!traceList?.length) return null;
  if (traceId && traceList.some((trace) => trace.trace_id === traceId)) {
    return traceId;
  }
  return traceList[Math.max(0, Math.min(traceList.length - 1, fallbackIndex))]?.trace_id ?? null;
};

export const getTraceDisplayName = (trace) => formatTraceLabel(trace);
