import { locale } from "./i18n";

export const CURRENCIES = [
  "EUR", "USD", "GBP", "CHF", "CAD", "AUD", "JPY", "CNY", "MAD", "TND", "THB", "SEK", "NOK", "DKK",
  "PLN", "CZK", "HUF", "TRY", "BRL", "MXN", "INR", "KRW", "SGD", "NZD", "ZAR",
];

/** "1 234,50" → 123450 centièmes ; null si la saisie n'est pas un montant positif. */
export function parseMoney(input: string): number | null {
  const s = input.replace(/[\s\u00a0\u202f]/g, "").replace(",", ".");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

/** 123450 → "1234,5" : valeur affichée dans un champ de formulaire. */
export const moneyInput = (cents: number) => String(cents / 100).replace(".", ",");

export function formatMoney(cents: number, currency: string) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    ...(cents % 100 === 0 ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}),
  }).format(cents / 100);
}
