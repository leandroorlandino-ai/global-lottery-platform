/**
 * Máquina de estados do bilhete (seção 4 do documento de arquitetura).
 * Só um bilhete "confirmed" participa do sorteio.
 */
export type TicketState =
  | "paid"
  | "sent"
  | "checking"
  | "review"
  | "confirmed"
  | "refunded"
  | "won"
  | "lost";

export type TicketEvent =
  | "submit"
  | "supplier_reported"
  | "supplier_failed"
  | "evidence_ok"
  | "evidence_mismatch"
  | "review_resolved"
  | "review_rejected"
  | "cutoff_passed"
  | "settled_won"
  | "settled_lost";

const TRANSITIONS: Record<TicketState, Partial<Record<TicketEvent, TicketState>>> = {
  paid: { submit: "sent", cutoff_passed: "refunded" },
  sent: { supplier_reported: "checking", supplier_failed: "refunded", cutoff_passed: "refunded" },
  checking: { evidence_ok: "confirmed", evidence_mismatch: "review", cutoff_passed: "refunded" },
  review: { review_resolved: "confirmed", review_rejected: "refunded", cutoff_passed: "refunded" },
  confirmed: { settled_won: "won", settled_lost: "lost" },
  refunded: {},
  won: {},
  lost: {},
};

export class InvalidTransitionError extends Error {
  constructor(
    public readonly from: TicketState,
    public readonly event: TicketEvent,
  ) {
    super(`Transição não permitida: "${event}" a partir de "${from}".`);
    this.name = "InvalidTransitionError";
  }
}

export function canApply(state: TicketState, event: TicketEvent): boolean {
  return TRANSITIONS[state][event] !== undefined;
}

export function nextState(state: TicketState, event: TicketEvent): TicketState {
  const to = TRANSITIONS[state][event];
  if (!to) throw new InvalidTransitionError(state, event);
  return to;
}

export function isFinal(state: TicketState): boolean {
  return Object.keys(TRANSITIONS[state]).length === 0;
}

export function participatesInDraw(state: TicketState): boolean {
  return state === "confirmed" || state === "won" || state === "lost";
}

export const TICKET_STATE_LABELS: Record<TicketState, string> = {
  paid: "Pago",
  sent: "Enviado ao fornecedor",
  checking: "Em conferência",
  review: "Em revisão",
  confirmed: "Confirmado",
  refunded: "Reembolsado",
  won: "Premiado",
  lost: "Não premiado",
};
