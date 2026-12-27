// Numbers as they are written on the instrument.

/** Latitude with two decimals and a decimal comma, for example `41,15° N`. */
export function formatLatitude(degrees: number): string {
  const value = new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(degrees);
  return `${value}° N`;
}
