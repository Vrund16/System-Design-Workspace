import { createContext, useContext, type ReactNode } from "react";

import { DEFAULT_USD_TO_INR_RATE } from "./currencyUtils";
import { useExchangeRate, type ExchangeRateState } from "./useExchangeRate";

const FALLBACK_CONTEXT_VALUE: ExchangeRateState = {
  rate: DEFAULT_USD_TO_INR_RATE,
  isLive: false,
  isRefreshing: false,
  lastUpdated: null,
  currency: "USD",
  setCurrency: () => {},
  refreshRate: async () => {},
  setCustomRate: () => {},
  resetRate: () => {},
};

const CurrencyContext = createContext<ExchangeRateState>(
  FALLBACK_CONTEXT_VALUE
);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const value = useExchangeRate();
  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): ExchangeRateState {
  return useContext(CurrencyContext);
}
