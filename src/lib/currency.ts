import type {AppLocale} from "@/i18n/routing";

/** Currencies a user may enter prices in. Šapice never converts between them. */
export const currencies = ["RSD", "EUR", "USD", "GBP"] as const;
export type Currency = (typeof currencies)[number];

export function isCurrency(value: unknown): value is Currency {
  return typeof value === "string" && (currencies as readonly string[]).includes(value);
}

const formatters = new Map<string, Intl.NumberFormat>();

/** Locale-aware money text. RSD is shown without minor units, other currencies with up to two. */
export function formatMoney(value: number, currency: Currency, locale: AppLocale) {
  const key = `${locale}:${currency}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale === "sr" ? "sr-RS" : "en", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "RSD" ? 0 : 2
    });
    formatters.set(key, formatter);
  }
  return formatter.format(value);
}
