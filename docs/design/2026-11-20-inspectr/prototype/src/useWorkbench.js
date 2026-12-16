import { useEffect, useRef, useState } from 'react';
import { initialOperations } from './fixtures';
import {
  defaultSort,
  filterOperations,
  countActiveFilters,
  getFilterOptions
} from './operationFilters';
import { toast } from 'sonner';
function saved(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}
function savedObject(key, fallback) {
  try {
    const parsed = JSON.parse(saved(key, 'null'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}
export function useWorkbench() {
  const [items, setItems] = useState(initialOperations);
  const [selectedId, setSelectedId] = useState(() => {
    const requested = new URLSearchParams(location.search).get('operation');
    return initialOperations().find((op) => op.id === requested)?.id || initialOperations()[0].id;
  });
  const [search, setSearch] = useState('');
  const [keepFilters, changeKeepFilters] = useState(
    () => saved('inspectr-prototype-keep-filters', 'false') === 'true'
  );
  const [keepSort, changeKeepSort] = useState(
    () => saved('inspectr-prototype-keep-sort', 'false') === 'true'
  );
  const [filters, setFilters] = useState(() =>
    keepFilters ? savedObject('inspectr-prototype-filters', {}) : {}
  );
  const [sort, setSort] = useState(() =>
    keepSort
      ? { ...defaultSort, ...savedObject('inspectr-prototype-sort', {}) }
      : { ...defaultSort }
  );
  const [view, changeView] = useState(() => saved('inspectr-prototype-view', 'table'));
  const [showQuery, changeShowQuery] = useState(
    () => saved('inspectr-prototype-query', 'false') === 'true'
  );
  const [theme, changeTheme] = useState(
    () =>
      new URLSearchParams(location.search).get('theme') ||
      saved('inspectr-prototype-theme', 'light')
  );
  const [page, setPage] = useState(() => {
    const requested = new URLSearchParams(location.search).get('operation');
    return Math.max(
      1,
      Math.floor(initialOperations().findIndex((op) => op.id === requested) / 4) + 1
    );
  });
  const [mobileDetail, setMobileDetail] = useState(false);
  const [tracing, changeTracing] = useState(
    () => new URLSearchParams(location.search).get('view') === 'trace'
  );
  const setTracing = (value) => {
    changeTracing(value);
    const url = new URL(location.href);
    if (value) {
      url.searchParams.set('view', 'trace');
      url.searchParams.set('operation', selectedId);
    } else {
      url.searchParams.delete('view');
      url.searchParams.delete('operation');
    }
    history.replaceState(null, '', url);
  };
  const [syncing, setSyncing] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);
  function persist(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* In-memory state still works with storage disabled. */
    }
  }
  const setView = (value) => {
    if (!value) return;
    changeView(value);
    persist('inspectr-prototype-view', value);
  };
  const setTheme = (value) => {
    changeTheme(value);
    persist('inspectr-prototype-theme', value);
  };
  const setShowQuery = (value) => {
    changeShowQuery(value);
    persist('inspectr-prototype-query', String(value));
  };
  useEffect(() => {
    persist('inspectr-prototype-keep-filters', String(keepFilters));
    persist('inspectr-prototype-filters', JSON.stringify(keepFilters ? filters : {}));
  }, [keepFilters, filters]);
  useEffect(() => {
    persist('inspectr-prototype-keep-sort', String(keepSort));
    persist('inspectr-prototype-sort', JSON.stringify(keepSort ? sort : defaultSort));
  }, [keepSort, sort]);
  const activeFilters = countActiveFilters(filters);
  const filterOptions = getFilterOptions(items);
  const filtered = filterOperations(items, search, filters, sort);
  const pageCount = Math.max(1, Math.ceil(filtered.length / 4));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * 4, currentPage * 4);
  const selected = items.find((op) => op.id === selectedId) || items[0];
  function select(op) {
    setSelectedId(op.id);
    setMobileDetail(true);
  }
  function updateFilters(next) {
    setFilters(next);
    setPage(1);
  }
  function clearFilters() {
    setSearch('');
    setFilters({});
    setPage(1);
  }
  function remove(ids) {
    const remaining = items.filter((op) => !ids.includes(op.id));
    setItems(remaining);
    if (ids.includes(selectedId)) setSelectedId(remaining[0]?.id || null);
    setPage(1);
    toast.success(ids.length === 1 ? 'Operation deleted' : ids.length + ' operations deleted', {
      description: 'Local prototype data only.'
    });
  }
  function sync() {
    setSyncing(true);
    timer.current = setTimeout(() => {
      setItems(initialOperations());
      setSelectedId(initialOperations()[0].id);
      setPage(1);
      setSyncing(false);
      toast.success('Operations synced', { description: 'Sample capture restored.' });
    }, 450);
  }
  function importCapture(capture) {
    setItems(capture);
    setSelectedId(capture[0]?.id || null);
    clearFilters();
    setMobileDetail(false);
    toast.success('Capture imported', {
      description: capture.length + ' sample operations loaded locally.'
    });
  }
  function removeTag(tag) {
    setItems((current) =>
      current.map((op) =>
        op.id === selectedId ? { ...op, tags: op.tags.filter((t) => t !== tag) } : op
      )
    );
  }
  return {
    items,
    selected,
    selectedId,
    select,
    search,
    setSearch: (value) => {
      setSearch(value);
      setPage(1);
    },
    filters,
    updateFilters,
    activeFilters,
    filterOptions,
    sort,
    updateSort: (value) => {
      setSort(value);
      setPage(1);
    },
    keepFilters,
    setKeepFilters: changeKeepFilters,
    keepSort,
    setKeepSort: changeKeepSort,
    clearFilters,
    view,
    setView,
    showQuery,
    setShowQuery,
    theme,
    setTheme,
    page: currentPage,
    setPage,
    pageCount,
    filtered,
    visible,
    remove,
    removeTag,
    importCapture,
    mobileDetail,
    setMobileDetail,
    tracing,
    setTracing,
    syncing,
    sync
  };
}
