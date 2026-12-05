import React, { createContext, useContext } from 'react';

// Internal entry point only. Do not export this provider from the library API.
const PayloadExperiment = createContext(false);
export const payloadExperimentEnabled = (development, search = '') =>
  development === true && new URLSearchParams(search).get('inspectr_payload_viewer') === 'compare';
export function PayloadExperimentProvider({ enabled = false, children }) {
  return (
    <PayloadExperiment.Provider value={enabled === true}>{children}</PayloadExperiment.Provider>
  );
}
export function usePayloadExperiment() {
  const internal = useContext(PayloadExperiment);
  return (
    internal ||
    payloadExperimentEnabled(
      import.meta.env.DEV,
      typeof window === 'undefined' ? '' : window.location.search
    )
  );
}
