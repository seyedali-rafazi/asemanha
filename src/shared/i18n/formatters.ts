import type { AppLanguage } from "./index";

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"] as const;

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

/**
 * Converts ASCII digits (0-9) to Persian digits when language is "fa".
 * Do NOT use on aircraft callsigns, types, ICAO24 IDs, IATA/ICAO codes, or squawks.
 */
export function formatDigits(value: string | number, language: AppLanguage): string {
  return language === "fa" ? toPersianDigits(value) : String(value);
}

/**
 * Formats a numeric value using locale-appropriate grouping and digits
 * (Persian digits in "fa", Western digits in "en").
 */
export function formatNumber(
  value: number,
  language: AppLanguage,
  options?: Intl.NumberFormatOptions
): string {
  const locale = language === "fa" ? "fa-IR" : "en-US";
  return new Intl.NumberFormat(locale, options).format(value);
}

export function formatTime(date: Date, language: AppLanguage): string {
  return date.toLocaleTimeString(language === "fa" ? "fa-IR" : "en-US");
}

export function formatDate(date: Date, language: AppLanguage): string {
  return date.toLocaleDateString(language === "fa" ? "fa-IR" : "en-US");
}

export function formatDateTime(date: Date, language: AppLanguage): string {
  return date.toLocaleString(language === "fa" ? "fa-IR" : "en-US");
}
