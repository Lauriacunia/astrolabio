// Numbers as they are written on the instrument.

/** Latitude with two decimals and the decimal mark of the language, for example `41,15° N`. */
export function formatLatitude(degrees: number, locale: string): string {
  const value = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(degrees);
  return `${value}° N`;
}
