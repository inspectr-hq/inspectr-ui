import { useEffect, useRef, useState } from 'react';
import { ChevronDown, RefreshCw, PlugZap, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { toast } from 'sonner';

export function ConnectionPopover() {
  const [configuration, setConfiguration] = useState({
    endpoint: 'https://api.inspectr.test',
    channel: 'staging',
    accessCode: ''
  });
  const [draft, setDraft] = useState(configuration);
  const [reconnecting, setReconnecting] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  function connect(message, next = configuration) {
    setConfiguration(next);
    setReconnecting(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setReconnecting(false);
      toast.success(message, { description: 'Local simulation. No connection was made.' });
    }, 500);
  }

  return (
    <Popover onOpenChange={(open) => open && setDraft(configuration)}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="connection-trigger"
          aria-label={(reconnecting ? 'Reconnecting' : 'Connected') + ', connection settings'}
        >
          <span className="connection-dot" data-pending={reconnecting} aria-hidden="true" />
          <span className="connection-label">{reconnecting ? 'Reconnecting' : 'Connected'}</span>
          <ChevronDown data-icon="inline-end" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="connection-popover" aria-label="Connection settings">
        <div className="connection-popover-heading">
          <PopoverTitle>Connection</PopoverTitle>
          <Button
            variant="outline"
            size="sm"
            disabled={reconnecting}
            onClick={() => connect('Connection refreshed')}
          >
            <RefreshCw data-icon="inline-start" aria-hidden="true" />
            {reconnecting ? 'Reconnecting' : 'Reconnect'}
          </Button>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            connect('Endpoint saved', {
              ...configuration,
              endpoint: draft.endpoint.replace(/\/+$/, '')
            });
          }}
        >
          <Field>
            <FieldLabel htmlFor="connection-endpoint">Inspectr API endpoint</FieldLabel>
            <Input
              id="connection-endpoint"
              type="url"
              required
              value={draft.endpoint}
              onChange={(event) => setDraft({ ...draft, endpoint: event.target.value })}
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
          <Button type="submit" variant="outline" size="sm" disabled={reconnecting}>
            <Save data-icon="inline-start" aria-hidden="true" />
            Save endpoint
          </Button>
        </form>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            connect('Channel registered', {
              ...configuration,
              channel: draft.channel,
              accessCode: draft.accessCode
            });
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="connection-channel">Channel</FieldLabel>
              <Input
                id="connection-channel"
                required
                value={draft.channel}
                onChange={(event) => setDraft({ ...draft, channel: event.target.value })}
                autoComplete="off"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="connection-access-code">Access code</FieldLabel>
              <Input
                id="connection-access-code"
                type="password"
                value={draft.accessCode}
                onChange={(event) => setDraft({ ...draft, accessCode: event.target.value })}
                placeholder="Enter access code"
                autoComplete="off"
              />
            </Field>
          </FieldGroup>
          <Button type="submit" size="sm" disabled={reconnecting}>
            <PlugZap data-icon="inline-start" aria-hidden="true" />
            Register channel
          </Button>
        </form>
        <p className="connection-note">Prototype connection. Changes stay in this session.</p>
      </PopoverContent>
    </Popover>
  );
}
