import { useCallback, useEffect, useState } from "react";

import {
  DEFAULT_USD_TO_INR_RATE,
  type SupportedCurrency,
} from "./currencyUtils";

const STORAGE_RATE_KEY = "aew:usd-inr-rate:v1";
const STORAGE_CURRENCY_KEY = "aew:display-currency:v1";

export interface ExchangeRateState {
  rate: number;
  isLive: boolean;
  isRefreshing: boolean;
  lastUpdated: number | null;
  currency: SupportedCurrency;
  setCurrency: (next: SupportedCurrency) => void;
  refreshRate: () => Promise<void>;
  setCustomRate: (nextRate: number) => void;
  resetRate: () => void;
}

async function fetchLiveUsdToInr(): Promise<number> {
  // Primary: Frankfurter v1 direct endpoint (no 301 redirect, CORS enabled)
  try {
    const res = await fetch(
      "https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR",
      { cache: "no-store" }
    );
    if (res.ok) {
      const data = (await res.json()) as { rates?: { INR?: number } };
      const inr = data?.rates?.INR;
      if (typeof inr === "number" && Number.isFinite(inr) && inr > 0) {
        return Number(inr.toFixed(4));
      }
    }
  } catch {
    // Fall through to backup provider
  }

  // Backup: ExchangeRate-API open endpoint (CORS enabled)
  const fallbackRes = await fetch("https://open.er-api.com/v6/latest/USD", {
    cache: "no-store",
  });
  if (!fallbackRes.ok) {
    throw new Error(`FX lookup failed (${fallbackRes.status})`);
  }
  const fallbackData = (await fallbackRes.json()) as {
    rates?: { INR?: number };
  };
  const fallbackInr = fallbackData?.rates?.INR;
  if (
    typeof fallbackInr !== "number" ||
    !Number.isFinite(fallbackInr) ||
    fallbackInr <= 0
  ) {
    throw new Error("Invalid INR rate in FX payload");
  }
  return Number(fallbackInr.toFixed(4));
}

export function useExchangeRate(): ExchangeRateState {
  const [rate, setRate] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_RATE_KEY);
      const parsed = saved ? Number(saved) : NaN;
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_USD_TO_INR_RATE;
  });

  const [currency, setCurrencyState] = useState<SupportedCurrency>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_CURRENCY_KEY);
      if (saved === "USD" || saved === "INR") return saved;
    } catch {
      // Ignore storage errors
    }
    return "USD";
  });

  const [isLive, setIsLive] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const setCurrency = useCallback((next: SupportedCurrency) => {
    setCurrencyState(next);
    try {
      window.localStorage.setItem(STORAGE_CURRENCY_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshRate = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const liveInr = await fetchLiveUsdToInr();
      setRate(liveInr);
      setIsLive(true);
      setLastUpdated(Date.now());
      try {
        window.localStorage.setItem(STORAGE_RATE_KEY, String(liveInr));
      } catch {
        // Ignore storage errors
      }
    } catch {
      setIsLive(false);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const setCustomRate = useCallback((nextRate: number) => {
    if (!Number.isFinite(nextRate) || nextRate <= 0) return;
    const rounded = Number(nextRate.toFixed(4));
    setRate(rounded);
    setIsLive(false);
    setLastUpdated(Date.now());
    try {
      window.localStorage.setItem(STORAGE_RATE_KEY, String(rounded));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const resetRate = useCallback(() => {
    setRate(DEFAULT_USD_TO_INR_RATE);
    setIsLive(false);
    setLastUpdated(null);
    try {
      window.localStorage.removeItem(STORAGE_RATE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    void refreshRate();
  }, [refreshRate]);

  return {
    rate,
    isLive,
    isRefreshing,
    lastUpdated,
    currency,
    setCurrency,
    refreshRate,
    setCustomRate,
    resetRate,
  };
}