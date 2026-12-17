import { RefreshCw } from "lucide-react";

import { useCurrency } from "./CurrencyContext";

export interface CurrencyConverterBarProps {
  defaultUsdAmount?: number;
}

export function CurrencyConverterBar(_props: CurrencyConverterBarProps) {
  const {
    rate,
    isLive,
    isRefreshing,
    lastUpdated,
    currency,
    setCurrency,
    refreshRate,
  } = useCurrency();

  return (
    <div
      aria-label="Currency Display Bar"
      className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-slate-200 bg-slate-50/90 px-3 py-1.5 text-xs"
    >
      {/* Global USD / INR Display Toggle */}
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Cost Display
        </span>
        <div
          role="group"
          aria-label="Global cost display currency"
          className="inline-flex rounded-md border border-slate-300 bg-white p-0.5"
        >
          <button
            type="button"
            onClick={() => setCurrency("USD")}
            aria-pressed={currency === "USD"}
            className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${currency === "USD"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
              }`}
          >
            USD ($)
          </button>
          <button
            type="button"
            onClick={() => setCurrency("INR")}
            aria-pressed={currency === "INR"}
            className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${currency === "INR"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
              }`}
          >
            INR (₹)
          </button>
        </div>
      </div>

      {/* Live Rate Pill & Refresh Button */}
      <div className="flex items-center gap-1.5">
        <span
          title={
            lastUpdated
              ? `Updated ${new Date(lastUpdated).toLocaleTimeString()}`
              : "Live USD/INR exchange rate"
          }
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${isLive
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-slate-300 bg-white text-slate-700"
            }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${isLive ? "bg-emerald-500" : "bg-amber-500"
              }`}
          />
          <span>1 USD = ₹{rate.toFixed(2)}</span>
        </span>

        <button
          type="button"
          onClick={() => void refreshRate()}
          disabled={isRefreshing}
          aria-label="Refresh exchange rate"
          title="Refresh live USD/INR exchange rate"
          className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
}