/**
 * Lê um valor em reais digitado ou salvo de qualquer forma comum:
 * "R$ 1.200,50", "1200,50", "150.5", "1.500" ou um número.
 * Retorna null quando não há um valor reconhecível.
 */
export function parseMoney(value: string | number | null | undefined): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (!value) return null;

  const text = value.replace(/[R$\s]/g, '');
  if (!/\d/.test(text)) return null;

  let normalized = text;
  if (text.includes(',')) {
    // Com vírgula, ela separa os centavos e os pontos são milhares.
    normalized = text.replace(/\./g, '').replace(',', '.');
  } else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(text)) {
    // "1.500" ou "1.500.000": pontos de milhar.
    normalized = text.replace(/\./g, '');
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Texto para preencher um campo de valor: 150.5 vira "150,50". */
export function formatMoneyInput(value: number): string {
  return value.toFixed(2).replace('.', ',');
}
