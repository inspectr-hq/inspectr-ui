import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import InspectrContext from '../../src/context/InspectrContext.jsx';
import useTraceFilters from '../../src/hooks/useTraceFilters.jsx';
import { countTraceFilters } from '../../src/utils/traceFilters.js';

function storage(initial) {
  const values = new Map(Object.entries(initial));
  const adapter = {
    get: (key) => (values.has(key) ? values.get(key) : null),
    set: (key, value) => values.set(key, value),
    remove: (key) => values.delete(key)
  };
  return {
    values,
    wrapper: ({ children }) => (
      <InspectrContext.Provider value={{ storageAdapter: adapter }}>
        {children}
      </InspectrContext.Provider>
    )
  };
}
describe('Trace filter persistence', () => {
  it('restores saved filters once and leaves Reset all cleared through reload', async () => {
    const { values, wrapper } = storage({
      traceTimelinePersistFilters: 'true',
      traceTimelineFilters: JSON.stringify({ path: '/orders', method: ['POST'] })
    });
    const first = renderHook(() => useTraceFilters(), { wrapper });
    expect(first.result.current.filters.path).toBe('/orders');
    act(() => first.result.current.setFilters({}));
    await waitFor(() => expect(values.has('traceTimelineFilters')).toBe(false));
    expect(first.result.current.filters).toEqual({});
    first.unmount();
    const reloaded = renderHook(() => useTraceFilters(), { wrapper });
    expect(reloaded.result.current.filters).toEqual({});
  });
  it('persists the current selection only while enabled, including zero bounds', async () => {
    const { values, wrapper } = storage({});
    const { result } = renderHook(() => useTraceFilters(), { wrapper });
    act(() => result.current.setFilters({ durationMax: 0 }));
    expect(values.has('traceTimelineFilters')).toBe(false);
    act(() => result.current.setPersistFilters(true));
    await waitFor(() =>
      expect(JSON.parse(values.get('traceTimelineFilters'))).toEqual({ durationMax: 0 })
    );
    expect(countTraceFilters(result.current.filters)).toBe(1);
    act(() => result.current.setPersistFilters(false));
    await waitFor(() => expect(values.has('traceTimelineFilters')).toBe(false));
    expect(result.current.filters.durationMax).toBe(0);
  });
  it.each(['{bad json', '[]', 'null'])('ignores malformed saved filter objects', (saved) => {
    const { wrapper } = storage({
      traceTimelinePersistFilters: 'true',
      traceTimelineFilters: saved
    });
    const { result } = renderHook(() => useTraceFilters(), { wrapper });
    expect(result.current.filters).toEqual({});
  });
});
