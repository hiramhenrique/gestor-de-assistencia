/** Converte "dd/mm/aaaa hh:mm" (formato das O.S.) ou ISO em Date. Retorna null se for inválida. */
export function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;

  const match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2}))?/);
  if (match) {
    const [, day, month, year, hour = '0', minute = '0'] = match;
    const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
    const isReal = date.getMonth() === Number(month) - 1 && date.getDate() === Number(day);
    return isReal ? date : null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
