// src/components/settings/SettingsApiEndpoint.jsx
import React, { useState } from 'react';
import { Input } from '../ui/input';
import { Separator as Divider } from '../ui/separator';
import { useInspectr } from '../../context/InspectrContext';

export default function SettingsApiEndpoint() {
  const { apiEndpoint, setApiEndpoint, client } = useInspectr();
  const [localEndpoint, setLocalEndpoint] = useState(apiEndpoint);
  const [error, setError] = useState(null);

  const handleSaveEndpoint = async (e) => {
    e.preventDefault();
    const cleaned = localEndpoint.replace(/\/+$/, '');
    setApiEndpoint(cleaned);
    client.configure({ apiEndpoint: cleaned });
    // Ping the service to verify the endpoint
    try {
      setError(null);
      await client.service.getHealth();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <form
        className="grid grid-cols-1 gap-10 md:grid-cols-3 items-end"
        onSubmit={handleSaveEndpoint}
      >
        <div className="self-start">
          <h2 className="font-semibold text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
            API Endpoint
          </h2>
          <p className="mt-1 text-inspectr-default leading-6 text-inspectr-content dark:text-dark-inspectr-content">
            Set the base URL for the Inspectr API.
          </p>
        </div>
        <div className="sm:max-w-3xl md:col-span-2">
          <Input
            id="api-endpoint"
            name="api-endpoint"
            placeholder="https://localhost:4004/api"
            value={localEndpoint}
            onChange={(event) => setLocalEndpoint(event.target.value)}
            className={`mt-2 focus:ring-2 focus:ring-offset-0 ${
              error
                ? 'border-red-500 text-red-900 placeholder-red-300 focus:ring-red-500 focus:border-red-500'
                : ''
            }`}
          />
          {error && <p className="mt-2 text-sm text-red-600">Cannot connect to {localEndpoint}</p>}
          <div className="flex items-center justify-end space-x-4 pt-4">
            <button
              type="submit"
              className="whitespace-nowrap rounded-inspectr-default bg-inspectr-brand px-4 py-2.5 text-inspectr-default font-medium text-inspectr-brand-inverted shadow-inspectr-input hover:bg-inspectr-brand-emphasis dark:bg-dark-inspectr-brand dark:text-dark-inspectr-brand-inverted dark:shadow-dark-inspectr-input dark:hover:bg-dark-inspectr-brand-emphasis"
            >
              Save API Endpoint
            </button>
          </div>
        </div>
      </form>
      <Divider className="my-10" />
    </>
  );
}
