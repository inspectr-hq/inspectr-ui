// src/components/operations/SettingsPanel.jsx
import React, { useState, useEffect, useRef } from 'react';
import { RiPlugLine, RiRefreshLine, RiSaveLine } from '@remixicon/react';
import logo from '../../assets/brand_logo_app.svg';
import ConnectionStatusIndicator from '../ConnectionStatusIndicator.jsx';
import { useInspectr } from '../../context/InspectrContext';

const SettingsPanel = ({ placement = 'footer' }) => {
  const {
    apiEndpoint,
    setApiEndpoint,
    connectionStatus,
    channelCode,
    setChannelCode,
    channel,
    setChannel,
    client,
    userInitiatedRegistrationRef,
    handleRegister: onRegister,
    attemptReRegistration: onReconnect,
    resetReRegistration
  } = useInspectr();

  const [isOpen, setIsOpen] = useState(false);
  const [endpointInput, setEndpointInput] = useState(apiEndpoint);
  const [channelCodeInput, setChannelCodeInput] = useState(channelCode);
  const [channelInput, setChannelInput] = useState(channel);
  const isHeaderPlacement = placement === 'header';
  const settingsRef = useRef(null);

  const connectionColors = {
    connected: 'bg-emerald-500',
    reconnecting: 'bg-amber-500 animate-pulse',
    disconnected: 'bg-rose-500'
  };

  // Sync input fields with props when they change, but only if the panel is closed
  // This prevents loops when the user is actively editing the fields
  useEffect(() => {
    if (!isOpen) {
      setEndpointInput(apiEndpoint);
      setChannelCodeInput(channelCode);
      setChannelInput(channel);
    }
  }, [apiEndpoint, channelCode, channel, isOpen]);

  useEffect(() => {
    if (!isHeaderPlacement || !isOpen) return undefined;

    const dismiss = (event) => {
      if (event.type === 'keydown' && event.key === 'Escape') {
        setIsOpen(false);
      } else if (event.type === 'pointerdown' && !settingsRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', dismiss);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [isHeaderPlacement, isOpen]);

  // Save API Endpoint configuration.
  const handleSaveEndpoint = () => {
    // Normalize the endpoint by removing trailing slashes
    const newEndpoint = endpointInput.replace(/\/+$/, '');
    setApiEndpoint(newEndpoint);
    client.configure({ apiEndpoint: newEndpoint });
    userInitiatedRegistrationRef.current = false;
    onRegister(channelCode, channel, '', true);
  };

  // Trigger registration
  const handleRegister = () => {
    // This prevents the auto-registration useEffect from running
    userInitiatedRegistrationRef.current = true;

    setChannelCode(channelCodeInput);
    setChannel(channelInput);
    onRegister(channelCodeInput, channelInput, '', true);
  };

  return (
    <div
      ref={settingsRef}
      className={isHeaderPlacement ? 'relative' : 'fixed bottom-0 left-0 z-40 w-full'}
    >
      {isHeaderPlacement ? (
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls="inspectr-connection-settings"
          aria-label={`${connectionStatus}, connection settings`}
          className="inline-flex h-8 items-center gap-2 rounded-md px-2 text-caption text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setIsOpen((prev) => !prev)}
        >
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${connectionColors[connectionStatus] || connectionColors.disconnected}`}
          />
          <span className="capitalize">{connectionStatus}</span>
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="size-3.5">
            <path
              fillRule="evenodd"
              d="M5.22 7.22a.75.75 0 0 1 1.06 0L10 10.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.28a.75.75 0 0 1 0-1.06Z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      ) : (
        <div
          className="flex w-full cursor-pointer select-none items-center justify-between bg-gray-200 px-4 py-2 dark:bg-dark-inspectr-background-subtle"
          onClick={() => setIsOpen((prev) => !prev)}
        >
          <ConnectionStatusIndicator
            status={connectionStatus}
            onReconnect={(e) => {
              e.stopPropagation();
              resetReRegistration();
              onReconnect();
            }}
          />
          <a
            href="https://github.com/inspectr-hq/inspectr"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2"
            onClick={(event) => event.stopPropagation()}
          >
            <img src={logo} alt="Inspectr Logo" className="h-6" />
            <span className="text-sm font-semibold text-gray-700 dark:text-dark-inspectr-content">
              Inspectr
            </span>
          </a>
        </div>
      )}

      {/* React 18 forwards the empty inert attribute; a boolean value is dropped. */}
      <div
        id={isHeaderPlacement ? 'inspectr-connection-settings' : undefined}
        role={isHeaderPlacement ? 'region' : undefined}
        aria-label={isHeaderPlacement ? 'Connection configuration' : undefined}
        aria-hidden={isHeaderPlacement ? !isOpen : undefined}
        inert={isHeaderPlacement && !isOpen ? '' : undefined}
        className={`border-border bg-background text-foreground transition-all duration-200 ${
          isHeaderPlacement
            ? `absolute right-0 top-[calc(100%+8px)] z-50 w-[min(340px,calc(100vw-24px))] rounded-lg border shadow-lg ${isOpen ? 'max-h-[min(36rem,calc(100vh-4rem))] overflow-y-auto opacity-100 py-4' : 'pointer-events-none max-h-[min(36rem,calc(100vh-4rem))] overflow-hidden opacity-0 py-0'}`
            : `overflow-hidden border-t border-gray-300 bg-gray-100 dark:border-dark-inspectr-border dark:bg-dark-inspectr-background ${isOpen ? 'max-h-96 opacity-100 py-4' : 'max-h-0 opacity-0 py-0'}`
        }`}
      >
        <div className={isHeaderPlacement ? 'px-4' : 'px-6'}>
          <div
            className={`${isHeaderPlacement ? 'mb-3' : 'mb-4'} flex items-center justify-between gap-3`}
          >
            <h2
              className={`font-semibold text-gray-800 dark:text-dark-inspectr-content-strong ${isHeaderPlacement ? 'text-sm' : 'text-lg'}`}
            >
              {isHeaderPlacement ? 'Connection' : 'Configuration'}
            </h2>
            {isHeaderPlacement ? (
              <button
                type="button"
                disabled={connectionStatus === 'reconnecting'}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-input bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                onClick={() => {
                  resetReRegistration();
                  onReconnect();
                }}
              >
                <RiRefreshLine aria-hidden="true" className="size-3.5" />
                {connectionStatus === 'reconnecting' ? 'Reconnecting' : 'Reconnect'}
              </button>
            ) : null}
          </div>
          <div className={`grid ${isHeaderPlacement ? 'grid-cols-1 gap-3' : 'grid-cols-3 gap-6'}`}>
            {/* Column 1: API Endpoint */}
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                Inspectr API endpoint
              </label>
              <input
                type={isHeaderPlacement ? 'url' : 'text'}
                placeholder="Enter API Endpoint..."
                value={endpointInput}
                onChange={(e) => setEndpointInput(e.target.value)}
                className={`${isHeaderPlacement ? 'h-8' : 'h-9'} w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring`}
              />
              <button
                onClick={handleSaveEndpoint}
                className={`${isHeaderPlacement ? 'mt-2 inline-flex h-7 items-center gap-1.5 rounded-md border border-input bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted' : 'mt-2 rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
              >
                {isHeaderPlacement ? <RiSaveLine aria-hidden="true" className="size-3.5" /> : null}
                Save
                {isHeaderPlacement ? ' endpoint' : null}
              </button>
            </div>

            {isHeaderPlacement ? (
              <div className="border-t border-border" aria-hidden="true" />
            ) : null}

            {/* Column 2: Access Code */}
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">Channel</label>
              <input
                type="text"
                placeholder="Enter Channel..."
                value={channelInput}
                onChange={(e) => setChannelInput(e.target.value)}
                className={`${isHeaderPlacement ? 'h-8' : 'h-9'} w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring`}
              />
              {!isHeaderPlacement ? (
                <button
                  onClick={handleRegister}
                  className="mt-2 rounded-md bg-green-600 px-3 py-1.5 text-sm text-white hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800"
                >
                  Register
                </button>
              ) : null}
            </div>

            {/* Column 3: Channel */}
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">Access code</label>
              <input
                type="text"
                type={isHeaderPlacement ? 'password' : 'text'}
                placeholder={isHeaderPlacement ? 'Enter access code' : 'Enter Access Code...'}
                value={channelCodeInput}
                onChange={(e) => setChannelCodeInput(e.target.value)}
                className={`${isHeaderPlacement ? 'h-8' : 'h-9'} w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring`}
              />
            </div>
          </div>
          {isHeaderPlacement ? (
            <button
              onClick={handleRegister}
              className="mt-3 inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RiPlugLine aria-hidden="true" className="size-3.5" />
              Register channel
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
