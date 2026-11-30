import type {AppLocale} from "@/i18n/routing";

const formatters = new Map<string, Intl.NumberFormat>();

/**
 * Fixed-precision number for display: decimal comma in Serbian, decimal point in English and no
 * thousands grouping, so technical values read like dimensions on a drawing. Exports (CSV/JSON)
 * keep `toFixed` so they stay machine-readable.
 */
export function formatDecimal(value: number, digits: number, locale: AppLocale): string {
  const key = `${locale}:${digits}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale === "sr" ? "sr-RS" : "en", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: false,
      signDisplay: "negative"
    });
    formatters.set(key, formatter);
  }
  return formatter.format(value);
}
