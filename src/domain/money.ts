/**
 * Dinheiro sempre em unidades mínimas inteiras (centavos), nunca em decimais
 * aproximados. Regra 3 do documento de arquitetura.
 */
export type Currency = "USD";

export interface Money {
  readonly amountMinor: number;
  readonly currency: Currency;
}

export function money(amountMinor: number, currency: Currency = "USD"): Money {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new Error(`Valor inválido: ${amountMinor}. Use centavos inteiros.`);
  }
  return { amountMinor, currency };
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error("Moedas diferentes não podem ser somadas sem câmbio.");
  }
  return money(a.amountMinor + b.amountMinor, a.currency);
}

export function multiplyMoney(m: Money, factor: number): Money {
  if (!Number.isSafeInteger(factor) || factor < 0) {
    throw new Error("O multiplicador deve ser um inteiro não negativo.");
  }
  return money(m.amountMinor * factor, m.currency);
}

export function formatMoney(m: Money, locale = "pt-BR"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: m.currency,
  }).format(m.amountMinor / 100);
}

export function formatMinor(amountMinor: number, currency: Currency = "USD"): string {
  return formatMoney(money(amountMinor, currency));
}
