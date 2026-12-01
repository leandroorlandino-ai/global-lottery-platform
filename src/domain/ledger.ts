/**
 * Razão contábil em partidas dobradas (regra 3 do documento).
 * Convenção: débito positivo, crédito negativo. Cada transação soma zero.
 * Nada é apagado: correções entram como novas transações.
 */
export type AccountId =
  | "psp_clearing"
  | "customer_awaiting_purchase"
  | "supplier_payable"
  | "platform_revenue"
  | "prize_receivable"
  | "customer_prize_balance";

export const ACCOUNT_LABELS: Record<AccountId, string> = {
  psp_clearing: "Pagamentos em trânsito (provedor)",
  customer_awaiting_purchase: "Valores de clientes aguardando compra",
  supplier_payable: "A pagar à LTech (custo dos bilhetes)",
  platform_revenue: "Receita de taxas de serviço",
  prize_receivable: "Prêmios a receber da LTech",
  customer_prize_balance: "Prêmios devidos a clientes",
};

export interface Entry {
  account: AccountId;
  amountMinor: number;
}

export interface LedgerTx {
  id: string;
  idempotencyKey: string;
  kind: "payment" | "ticket_confirmed" | "refund" | "prize";
  reference: string;
  description: string;
  at: string;
  entries: Entry[];
}

export class UnbalancedTransactionError extends Error {
  constructor(sum: number) {
    super(`Transação desbalanceada: soma ${sum}, deveria ser 0.`);
    this.name = "UnbalancedTransactionError";
  }
}

export function assertBalanced(entries: Entry[]): void {
  if (entries.length < 2) throw new Error("Uma transação precisa de pelo menos dois lançamentos.");
  for (const entry of entries) {
    if (!Number.isSafeInteger(entry.amountMinor)) {
      throw new Error(`Lançamento com valor não inteiro: ${entry.amountMinor}`);
    }
  }
  const sum = entries.reduce((total, entry) => total + entry.amountMinor, 0);
  if (sum !== 0) throw new UnbalancedTransactionError(sum);
}

/** Registra uma transação. Repetir a mesma chave de idempotência não duplica nada. */
export function postTransaction(ledger: readonly LedgerTx[], tx: LedgerTx): LedgerTx[] {
  assertBalanced(tx.entries);
  if (ledger.some((existing) => existing.idempotencyKey === tx.idempotencyKey)) {
    return [...ledger];
  }
  return [...ledger, tx];
}

export function balances(ledger: readonly LedgerTx[]): Record<AccountId, number> {
  const result = Object.fromEntries(
    (Object.keys(ACCOUNT_LABELS) as AccountId[]).map((id) => [id, 0]),
  ) as Record<AccountId, number>;
  for (const tx of ledger) {
    for (const entry of tx.entries) result[entry.account] += entry.amountMinor;
  }
  return result;
}

/** Soma de todos os lançamentos. Tem que ser zero sempre. */
export function trialBalance(ledger: readonly LedgerTx[]): number {
  return ledger.reduce(
    (total, tx) => total + tx.entries.reduce((sum, entry) => sum + entry.amountMinor, 0),
    0,
  );
}

export function paymentEntries(totalMinor: number): Entry[] {
  return [
    { account: "psp_clearing", amountMinor: totalMinor },
    { account: "customer_awaiting_purchase", amountMinor: -totalMinor },
  ];
}

export function ticketConfirmedEntries(costMinor: number, feeMinor: number): Entry[] {
  return [
    { account: "customer_awaiting_purchase", amountMinor: costMinor + feeMinor },
    { account: "supplier_payable", amountMinor: -costMinor },
    { account: "platform_revenue", amountMinor: -feeMinor },
  ];
}

export function refundEntries(amountMinor: number): Entry[] {
  return [
    { account: "customer_awaiting_purchase", amountMinor },
    { account: "psp_clearing", amountMinor: -amountMinor },
  ];
}

export function prizeEntries(amountMinor: number): Entry[] {
  return [
    { account: "prize_receivable", amountMinor },
    { account: "customer_prize_balance", amountMinor: -amountMinor },
  ];
}
