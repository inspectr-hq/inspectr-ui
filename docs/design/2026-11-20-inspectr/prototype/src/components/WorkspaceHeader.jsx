import { useRef, useState } from 'react';
import { Upload, Download, Circle, Square, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { IconButton, download } from './patterns';
import { toast } from 'sonner';
// Secondary destinations use the existing Storybook screens rather than inventing redesigns.
const stories = {
  Insights: 'apps-insights-insightsapp--populated',
  Statistics: 'apps-dashboard-dashboardapp--populated',
  Rules: 'apps-rules-rulesapp--populated-workspace',
  Usage: 'apps-usage-usageapp--usage-licensed',
  Settings: 'apps-settings-settingsapp--default'
};
export function WorkspaceHeader({ model: m }) {
  const [recording, setRecording] = useState(false);
  const file = useRef(null);
  function importFile(event) {
    const uploaded = event.target.files?.[0];
    if (!uploaded) return;
    uploaded
      .text()
      .then((text) => {
        const value = JSON.parse(text);
        if (
          !Array.isArray(value) ||
          !value.every(
            (op) =>
              typeof op.id === 'string' &&
              typeof op.path === 'string' &&
              typeof op.method === 'string' &&
              typeof op.url === 'string' &&
              Array.isArray(op.tags) &&
              Array.isArray(op.query) &&
              Array.isArray(op.requestHeaders) &&
              Array.isArray(op.responseHeaders)
          )
        )
          throw new Error('Choose a capture exported from this prototype.');
        m.importCapture(value);
      })
      .catch((e) => toast.error('Could not import capture', { description: e.message }));
    event.target.value = '';
  }
  return (
    <header className="workspace-header">
      <a href="#history" className="wordmark" onClick={() => m.setTracing(false)}>
        Inspectr
      </a>
      <nav aria-label="Primary" className="primary-navigation">
        <div className="nav-left">
          {['Request History', 'Insights', 'Statistics', 'Rules'].map((name) =>
            name === 'Request History' ? (
              <a
                key={name}
                className="active"
                aria-current="page"
                href="#history"
                onClick={() => m.setTracing(false)}
              >
                {name}
              </a>
            ) : (
              <a
                key={name}
                href={'http://localhost:6006/?path=/story/' + stories[name]}
                target="_blank"
                rel="noreferrer"
                title={'Open existing ' + name + ' Storybook screen'}
              >
                {name}
              </a>
            )
          )}
        </div>
        <div className="nav-right">
          {['Usage', 'Settings'].map((name) => (
            <a
              key={name}
              href={'http://localhost:6006/?path=/story/' + stories[name]}
              target="_blank"
              rel="noreferrer"
              title={'Open existing ' + name + ' Storybook screen'}
            >
              {name}
            </a>
          ))}
        </div>
      </nav>
      <div className="workspace-utilities">
        <span className="connection">
          <Circle fill="currentColor" />
          Connected
        </span>
        <IconButton
          label={'Switch to ' + (m.theme === 'light' ? 'dark' : 'light') + ' mode'}
          icon={m.theme === 'light' ? Moon : Sun}
          variant="ghost"
          onClick={() => m.setTheme(m.theme === 'light' ? 'dark' : 'light')}
        />
        <input
          ref={file}
          type="file"
          accept="application/json"
          className="sr-only"
          aria-label="Import capture file"
          onChange={importFile}
        />
        <IconButton label="Import capture" icon={Upload} onClick={() => file.current.click()} />
        <IconButton
          label="Export capture"
          icon={Download}
          onClick={() => download(m.items, 'inspectr-capture.json')}
        />
        <Button
          className="recording-button"
          variant="outline"
          aria-pressed={recording}
          onClick={() => {
            setRecording(!recording);
            toast.info(recording ? 'Sample recording stopped' : 'Sample recording started', {
              description: 'Local simulation. No network traffic is captured.'
            });
          }}
        >
          {recording ? <Square data-icon="inline-start" /> : <Circle data-icon="inline-start" />}
          {recording ? 'Stop recording' : 'Start recording'}
        </Button>
      </div>
    </header>
  );
}
