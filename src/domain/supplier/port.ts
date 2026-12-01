import type { Line } from "../games";

/**
 * Contrato interno com o fornecedor de bilhetes (seção 6 do documento).
 * Este contrato é NOSSO: não descreve a API da LTech, que ainda não foi
 * documentada. O adaptador real será escrito na Fase 5, a partir da
 * documentação oficial, e mapeará cada operação para o que a LTech oferecer.
 */
export interface PurchaseRequest {
  idempotencyKey: string;
  ticketId: string;
  gameId: string;
  drawAt: string;
  lines: Line[];
}

export type SupplierEvent =
  | { type: "accepted"; supplierRef: string }
  | {
      type: "purchase_reported";
      supplierRef: string;
      serial: string;
      terminalAt: string;
      retailer: string;
      lines: Line[];
    }
  | { type: "purchase_failed"; supplierRef: string; reason: string };

export interface ScheduledSupplierEvent {
  afterMs: number;
  event: SupplierEvent;
}

export interface SupplierCapabilities {
  webhooks: boolean;
  statusQuery: boolean;
  cancel: boolean;
}

export interface SupplierPort {
  readonly name: string;
  readonly isSimulator: boolean;
  readonly capabilities: SupplierCapabilities;
  /** Pede a compra. Devolve os eventos que o fornecedor vai emitir depois. */
  requestPurchase(request: PurchaseRequest): ScheduledSupplierEvent[];
}
