// How the readings are written.

const degrees = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** `39,5°`. */
export const formatDegrees = (value: number): string => `${degrees.format(value)}°`;

/** `16 de abril`. The year is of no account. */
export const formatDate = ({ month, day }: { month: number; day: number }): string =>
  date.format(Date.UTC(2027, month - 1, day));
