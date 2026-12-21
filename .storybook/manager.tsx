import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { addons, types, useStorybookState } from 'storybook/manager-api';

function CameraIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 4h-5L7.8 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.8z" />
      <circle cx="12" cy="14" r="3.5" />
    </svg>
  );
}

function CaptureTool() {
  const { storyId, viewMode } = useStorybookState();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [scope, setScope] = useState<'full' | 'viewport'>('full');
  const [theme, setTheme] = useState<'light' | 'dark' | 'both'>('light');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [downloads, setDownloads] = useState<Array<{ name: string; url: string }>>([]);
  const container = useRef<HTMLDivElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const urls = useRef<string[]>([]);

  function clearDownloads() {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current = [];
    setDownloads([]);
  }

  useEffect(() => {
    return () => urls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    if (!open) return;
    function positionPopover() {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      setPosition({
        top: rect.bottom + 6,
        left: Math.max(8, Math.min(rect.right - 260, window.innerWidth - 268))
      });
    }
    function outside(event: MouseEvent) {
      const target = event.target as Node;
      if (!container.current?.contains(target) && !popover.current?.contains(target)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    positionPopover();
    window.addEventListener('resize', positionPopover);
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('resize', positionPopover);
    };
  }, [open]);

  async function capture() {
    clearDownloads();
    setError('');
    setBusy(true);
    try {
      const iframe = document.getElementById('storybook-preview-iframe') as HTMLIFrameElement | null;
      const previewUrl = new URL(iframe?.src || '/iframe.html', window.location.origin);
      const previewHash = iframe?.contentWindow?.location.hash || previewUrl.hash;
      const width = Math.max(320, Math.min(3840, Math.round(iframe?.clientWidth || 1440)));
      const height = Math.max(200, Math.min(2160, Math.round(iframe?.clientHeight || 900)));
      const result: Array<{ name: string; url: string }> = [];
      for (const selectedTheme of theme === 'both' ? ['light', 'dark'] : [theme]) {
        const response = await fetch('/__inspectr_story_capture', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: storyId, theme: selectedTheme, scope, width, height,
            args: previewUrl.searchParams.get('args'),
            globals: previewUrl.searchParams.get('globals'),
            hash: previewHash || undefined
          })
        });
        if (!response.ok) throw new Error(await response.text());
        const url = URL.createObjectURL(await response.blob());
        urls.current.push(url);
        result.push({ name: `${storyId}-${width}x${height}-${selectedTheme}.png`, url });
      }
      setDownloads(result);
    } catch (reason) {
      clearDownloads();
      setError(reason instanceof Error ? reason.message : 'Capture failed.');
    } finally {
      setBusy(false);
    }
  }

  if (viewMode !== 'story' || !storyId) return null;
  return (
    <div ref={container} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
      <style>{`
        .inspectr-capture-trigger { display: grid; place-items: center; width: 30px; height: 30px; border: 0; border-radius: 4px; background: transparent; color: inherit; cursor: pointer; }
        .inspectr-capture-trigger:hover, .inspectr-capture-trigger[aria-expanded=true] { background: rgba(100,116,139,.16); }
        .inspectr-capture-trigger:focus-visible, .inspectr-capture-pop button:focus-visible, .inspectr-capture-pop select:focus-visible, .inspectr-capture-pop a:focus-visible { outline: 2px solid #3478f6; outline-offset: 2px; }
        .inspectr-capture-pop { position: fixed; z-index: 10000; width: 260px; box-sizing: border-box; padding: 14px; border: 1px solid #cbd5e1; border-radius: 8px; background: #fff; color: #17212f; box-shadow: 0 8px 24px #0002; font: 13px/1.45 system-ui, sans-serif; display: grid; gap: 10px; }
        .inspectr-capture-pop label { display: grid; gap: 4px; font-weight: 500; }
        .inspectr-capture-pop select { width: 100%; padding: 6px; border: 1px solid #cbd5e1; border-radius: 5px; background: #fff; color: #17212f; }
        .inspectr-capture-pop button { padding: 7px 10px; border: 0; border-radius: 5px; background: #245df5; color: white; cursor: pointer; }
        .inspectr-capture-pop button:disabled { opacity: .6; cursor: wait; }
        .inspectr-capture-pop a { color: #245df5; overflow-wrap: anywhere; }
        .inspectr-capture-note { color: #536174; font-size: 12px; }
      `}</style>
      <button ref={trigger} className="inspectr-capture-trigger" type="button" title="Capture story screenshot"
        aria-label="Capture story screenshot" aria-expanded={open} onClick={() => setOpen(!open)}>
        <CameraIcon />
      </button>
      {open && createPortal(
        <div ref={popover} className="inspectr-capture-pop" style={position} role="region" aria-label="Story screenshot">
          <strong>Capture story</strong>
          <label>Area
            <select value={scope} onChange={(event) => setScope(event.target.value as typeof scope)}>
              <option value="full">Full story</option>
              <option value="viewport">Story viewport</option>
            </select>
          </label>
          <label>Theme
            <select value={theme} onChange={(event) => setTheme(event.target.value as typeof theme)}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="both">Light and dark</option>
            </select>
          </label>
          <span className="inspectr-capture-note">Uses the preview size and story args. Captures a fresh render.</span>
          <button type="button" disabled={busy} onClick={capture}>{busy ? 'Capturing…' : 'Capture PNG'}</button>
          {error && <span role="alert">{error}</span>}
          <div aria-live="polite">
            {downloads.map(({ name, url }) => <div key={name}><a href={url} download={name}>Download {name}</a></div>)}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

if (process.env.NODE_ENV !== 'production') {
  addons.register('inspectr/story-capture', () => {
    addons.add('inspectr/story-capture/tool', {
      type: types.TOOL,
      title: 'Capture story screenshot',
      render: CaptureTool
    });
  });
}
