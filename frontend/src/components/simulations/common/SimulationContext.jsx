"use client";

import { createContext, useContext } from "react";

const SimulationContext = createContext(null);

export function SimulationProvider({ value, children }) {
  return (
    <SimulationContext.Provider value={value}>
      {children}
    </SimulationContext.Provider>
  );
}

export function useSimulationContext() {
  return useContext(SimulationContext);
}
