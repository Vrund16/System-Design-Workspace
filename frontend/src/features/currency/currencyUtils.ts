export const DEFAULT_USD_TO_INR_RATE = 92.9805;
export const USD_TO_INR_RATE = DEFAULT_USD_TO_INR_RATE;

export type SupportedCurrency = "USD" | "INR";
export type CurrencyCode = SupportedCurrency;

export function convertUsdToCurrency(
  amountUsd: number,
  currency: SupportedCurrency,
  rate = DEFAULT_USD_TO_INR_RATE
): number {
  const safeUsd = Number.isFinite(amountUsd) ? amountUsd : 0;
  const converted = currency === "INR" ? safeUsd * rate : safeUsd;
  return Number(converted.toFixed(3));
}

/**
 * Formats a USD cost amount in either USD ($) or INR (₹) with up to 3 decimal places
 * of precision (e.g., $121.55, ₹11,301.77, $85).
 */
export function formatCost(
  amountUsd: number,
  currency: SupportedCurrency,
  rate = DEFAULT_USD_TO_INR_RATE
): string {
  const rounded = convertUsdToCurrency(amountUsd, currency, rate);

  if (currency === "INR") {
    return `₹${rounded.toLocaleString("en-IN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    })}`;
  }

  return `$${rounded.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })}`;
}