import type { Line } from "../games";
import type { PurchaseRequest, ScheduledSupplierEvent, SupplierPort } from "./port";

export type SupplierScenario = "normal" | "falha" | "divergencia" | "sem_resposta";

export const SUPPLIER_SCENARIO_LABELS: Record<SupplierScenario, string> = {
  normal: "Normal: compra confirmada com prova",
  falha: "Falha: o fornecedor não consegue comprar",
  divergencia: "Divergência: a imagem chega com um número errado",
  sem_resposta: "Sem resposta: nada chega até o corte",
};

/** Referência estável derivada da chave de idempotência: reenviar não gera outra compra. */
export function supplierRefFor(idempotencyKey: string): string {
  let hash = 2166136261;
  for (const char of idempotencyKey) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return `SIM-${hash.toString(16).toUpperCase().padStart(8, "0")}`;
}

function serialFor(supplierRef: string): string {
  const digits = supplierRef.replace(/\D/g, "").padEnd(12, "7").slice(0, 12);
  return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8, 12)}`;
}

function withOneWrongNumber(lines: Line[], mainPoolSize: number): Line[] {
  const [first, ...rest] = lines;
  const wrong = [...first.main];
  let replacement = (wrong[0] % mainPoolSize) + 1;
  while (wrong.includes(replacement)) replacement = (replacement % mainPoolSize) + 1;
  wrong[0] = replacement;
  return [{ ...first, main: wrong.sort((a, b) => a - b) }, ...rest];
}

/**
 * Simulador de fornecedor. Existe só em desenvolvimento e homologação e
 * nunca representa uma compra real: toda evidência sai marcada como SIMULAÇÃO.
 */
export function createSimulator(
  scenario: SupplierScenario,
  mainPoolSize: number,
  clock: () => number = () => Date.now(),
): SupplierPort {
  return {
    name: "Fornecedor simulado",
    isSimulator: true,
    capabilities: { webhooks: true, statusQuery: true, cancel: false },
    requestPurchase(request: PurchaseRequest): ScheduledSupplierEvent[] {
      const supplierRef = supplierRefFor(request.idempotencyKey);
      const accepted: ScheduledSupplierEvent = { afterMs: 700, event: { type: "accepted", supplierRef } };
      const report = (lines: Line[]): ScheduledSupplierEvent => ({
        afterMs: 2400,
        event: {
          type: "purchase_reported",
          supplierRef,
          serial: serialFor(supplierRef),
          terminalAt: new Date(clock() + 2400).toISOString(),
          retailer: "Ponto de venda simulado nº 042",
          lines,
        },
      });
      switch (scenario) {
        case "normal":
          return [accepted, report(request.lines)];
        case "divergencia":
          return [accepted, report(withOneWrongNumber(request.lines, mainPoolSize))];
        case "falha":
          return [
            accepted,
            {
              afterMs: 2200,
              event: {
                type: "purchase_failed",
                supplierRef,
                reason: "Terminal do ponto de venda indisponível (simulado).",
              },
            },
          ];
        case "sem_resposta":
          return [accepted];
      }
    },
  };
}
