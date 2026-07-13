const CURRENCY_LOCALE: Record<string, string> = {
  EUR: "es-ES",
  USD: "en-US",
  GBP: "en-GB",
  CHF: "de-CH",
  CAD: "en-CA",
  MXN: "es-MX",
  ARS: "es-AR",
  CLP: "es-CL",
  COP: "es-CO",
  PEN: "es-PE",
  UYU: "es-UY",
  BOB: "es-BO",
  PYG: "es-PY",
  VES: "es-VE",
  BRL: "pt-BR",
  DOP: "es-DO",
  GTQ: "es-GT",
  CRC: "es-CR",
  HNL: "es-HN",
  NIO: "es-NI",
  PAB: "es-PA",
};

export function localeForCurrency(currency: string): string {
  const code = currency.trim().toUpperCase();
  return CURRENCY_LOCALE[code] ?? "es-ES";
}

export function formatMoney(amount: number, currency: string): string {
  const code = currency.trim().toUpperCase();
  try {
    return new Intl.NumberFormat(localeForCurrency(code), {
      style: "currency",
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}
