import { useEffect, useRef } from 'react';

export default function useUnsavedChanges(dirty) {
  const dirtyRef = useRef(dirty);
  const permitted = useRef(false);
  const lastHash = useRef(typeof window === 'undefined' ? '' : window.location.hash);
  dirtyRef.current = dirty;

  useEffect(() => {
    if (!dirty) permitted.current = false;
  }, [dirty]);

  useEffect(() => {
    const beforeUnload = (event) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    };
    const hashChanged = (event) => {
      if (dirtyRef.current && !permitted.current && !window.confirm('Discard unsaved changes?')) {
        window.history.replaceState(
          null,
          '',
          lastHash.current || window.location.pathname + window.location.search
        );
        event.stopImmediatePropagation();
        return;
      }
      permitted.current = false;
      lastHash.current = window.location.hash;
    };
    const beforeNavigate = (event) => {
      if (dirtyRef.current && !window.confirm('Discard unsaved changes?')) event.preventDefault();
    };
    window.addEventListener('beforeunload', beforeUnload);
    window.addEventListener('hashchange', hashChanged, true);
    window.addEventListener('inspectr:before-navigate', beforeNavigate);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      window.removeEventListener('hashchange', hashChanged, true);
      window.removeEventListener('inspectr:before-navigate', beforeNavigate);
    };
  }, []);

  const allowNavigation = () => {
    permitted.current = dirtyRef.current;
  };
  const confirmDiscard = () => !dirtyRef.current || window.confirm('Discard unsaved changes?');
  return { confirmDiscard, allowNavigation };
}
