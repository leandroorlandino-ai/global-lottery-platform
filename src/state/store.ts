"use client";

import { DateTime } from "luxon";
import { useSyncExternalStore } from "react";
import { appendAudit, sha256Hex, type AuditActor, type AuditEntry } from "@/domain/audit";
import { LINES_PER_TICKET, requireGame } from "@/domain/catalog";
import { allGatesPass, checkoutGates, type Gate, type KycStatus } from "@/domain/compliance";
import { validateLine, type Line } from "@/domain/games";
import {
  paymentEntries,
  postTransaction,
  prizeEntries,
  refundEntries,
  ticketConfirmedEntries,
  type Entry,
  type LedgerTx,
} from "@/domain/ledger";
import { formatMinor } from "@/domain/money";
import { cryptoRandom } from "@/domain/rng";
import {
  countHits,
  drawResult,
  favorableResult,
  prizeAmountMinor,
  prizeTierFor,
  sameResult,
  type DrawResult,
} from "@/domain/results";
import { purchasableDraw } from "@/domain/schedule";
import { compareEvidence, renderSimulatedTicketSvg } from "@/domain/supplier/evidence";
import type { SupplierEvent } from "@/domain/supplier/port";
import { createSimulator, type SupplierScenario } from "@/domain/supplier/simulator";
import { isFinal, nextState, type TicketEvent, type TicketState } from "@/domain/ticket-state";

/* ------------------------------------------------------------------ */
/* Tipos                                                               */
/* ------------------------------------------------------------------ */

export type ResultScenario = "normal" | "favoravel" | "fontes_divergentes";

export const RESULT_SCENARIO_LABELS: Record<ResultScenario, string> = {
  normal: "Normal: resultado aleatório, fontes iguais",
  favoravel: "Favorável: o primeiro jogo confirmado ganha um prêmio intermediário",
  fontes_divergentes: "Fontes divergentes: a segunda fonte discorda",
};

export interface Profile {
  name: string;
  birthDate: string;
  countryCode: string;
  kycStatus: KycStatus;
  selfExcluded: boolean;
  dailyLimitMinor: number;
}

export interface CartItem {
  id: string;
  gameId: string;
  lines: Line[];
}

export interface OrderItem {
  gameId: string;
  drawAt: string;
  lines: Line[];
  officialMinor: number;
  feeMinor: number;
}

export type OrderStatus = "paid" | "completed" | "partially_refunded" | "refunded";

export interface Order {
  id: string;
  createdAt: string;
  items: OrderItem[];
  totalMinor: number;
  status: OrderStatus;
  ticketIds: string[];
}

export interface TicketPrize {
  lineIndex: number;
  tierCode: string;
  amountMinor: number;
}

export interface Ticket {
  id: string;
  orderId: string;
  gameId: string;
  drawAt: string;
  platformCutoffAt: string;
  lines: Line[];
  officialMinor: number;
  feeMinor: number;
  state: TicketState;
  history: { state: TicketState; at: string; note: string }[];
  scenario: SupplierScenario;
  processedEvents: string[];
  supplierRef?: string;
  serial?: string;
  terminalAt?: string;
  retailer?: string;
  evidenceSvg?: string;
  evidenceHash?: string;
  evidenceProblems?: string[];
  drawId?: string;
  prizes?: TicketPrize[];
}

export interface DrawRecord {
  id: string;
  gameId: string;
  at: string;
  sourceA: DrawResult;
  sourceB: DrawResult;
  verified: boolean;
  settled: boolean;
}

export interface DemoState {
  version: 1;
  hydrated: boolean;
  profile: Profile;
  cart: CartItem[];
  orders: Order[];
  tickets: Ticket[];
  ledger: LedgerTx[];
  audit: AuditEntry[];
  draws: DrawRecord[];
  supplierScenario: SupplierScenario;
  resultScenario: ResultScenario;
  spending: { day: string; spentMinor: number };
}

/* ------------------------------------------------------------------ */
/* Estado e assinatura                                                 */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = "glp-demo-v1";

export function initialState(): DemoState {
  return {
    version: 1,
    hydrated: false,
    profile: {
      name: "Cliente de demonstração",
      birthDate: "1990-05-10",
      countryCode: "XD",
      kycStatus: "approved",
      selfExcluded: false,
      dailyLimitMinor: 10_000,
    },
    cart: [],
    orders: [],
    tickets: [],
    ledger: [],
    audit: [],
    draws: [],
    supplierScenario: "normal",
    resultScenario: "normal",
    spending: { day: "", spentMinor: 0 },
  };
}

const serverState = initialState();
let state: DemoState = initialState();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setState(next: DemoState) {
  state = next;
  if (state.hydrated) {
    try {
      const { hydrated: _ignored, ...persisted } = state;
      void _ignored;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Armazenamento indisponível (aba anônima, cota cheia): a demo segue em memória.
    }
  }
  listeners.forEach((listener) => listener());
}

/** Lê o estado. Componentes derivam o que precisam com useMemo. */
export function useDemoState(): DemoState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  );
}

export function getDemoState(): DemoState {
  return state;
}

/* Fila: ações rodam uma de cada vez, para a trilha de auditoria não se embaralhar. */
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job, job);
  queue = run.catch(() => undefined);
  return run;
}

const nowIso = () => new Date().toISOString();
const newId = () => globalThis.crypto.randomUUID();
export const shortId = (id: string) => id.slice(0, 8).toUpperCase();

type AuditInput = { actor: AuditActor; action: string; entity: string; detail: string };

async function audited(s: DemoState, inputs: AuditInput[]): Promise<DemoState> {
  let audit = s.audit;
  for (const input of inputs) audit = await appendAudit(audit, { at: nowIso(), ...input });
  return { ...s, audit };
}

function post(s: DemoState, key: string, kind: LedgerTx["kind"], reference: string, description: string, entries: Entry[]): DemoState {
  return {
    ...s,
    ledger: postTransaction(s.ledger, {
      id: newId(),
      idempotencyKey: key,
      kind,
      reference,
      description,
      at: nowIso(),
      entries,
    }),
  };
}

function moveTicket(ticket: Ticket, event: TicketEvent, note: string): Ticket {
  const to = nextState(ticket.state, event);
  return { ...ticket, state: to, history: [...ticket.history, { state: to, at: nowIso(), note }] };
}

function replaceTicket(s: DemoState, ticket: Ticket): DemoState {
  return { ...s, tickets: s.tickets.map((t) => (t.id === ticket.id ? ticket : t)) };
}

function refreshOrders(s: DemoState): DemoState {
  const orders = s.orders.map((order) => {
    const tickets = s.tickets.filter((t) => t.orderId === order.id);
    const open = tickets.some((t) => ["paid", "sent", "checking", "review"].includes(t.state));
    const refunded = tickets.filter((t) => t.state === "refunded").length;
    const status: OrderStatus = open
      ? "paid"
      : refunded === tickets.length
        ? "refunded"
        : refunded > 0
          ? "partially_refunded"
          : "completed";
    return status === order.status ? order : { ...order, status };
  });
  return { ...s, orders };
}

function today(): string {
  return DateTime.now().toISODate() ?? "";
}

export function spentToday(s: DemoState): number {
  return s.spending.day === today() ? s.spending.spentMinor : 0;
}

/* ------------------------------------------------------------------ */
/* Simulador do fornecedor (timers só no navegador)                    */
/* ------------------------------------------------------------------ */

function schedulePurchase(ticket: Ticket) {
  const game = requireGame(ticket.gameId);
  const supplier = createSimulator(ticket.scenario, game.main.size);
  const events = supplier.requestPurchase({
    idempotencyKey: ticket.id,
    ticketId: ticket.id,
    gameId: ticket.gameId,
    drawAt: ticket.drawAt,
    lines: ticket.lines,
  });
  for (const scheduled of events) {
    window.setTimeout(() => void handleSupplierEvent(ticket.id, scheduled.event), scheduled.afterMs);
  }
}

/* ------------------------------------------------------------------ */
/* Ações                                                               */
/* ------------------------------------------------------------------ */

export function hydrate() {
  if (state.hydrated) return;
  let loaded: Partial<DemoState> | null = null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    loaded = raw ? (JSON.parse(raw) as Partial<DemoState>) : null;
  } catch {
    loaded = null;
  }
  const base = initialState();
  setState(loaded?.version === 1 ? { ...base, ...loaded, hydrated: true } : { ...base, hydrated: true });
  // Consulta ativa: bilhetes que estavam aguardando o fornecedor voltam a ser acompanhados.
  for (const ticket of state.tickets.filter((t) => t.state === "sent")) schedulePurchase(ticket);
}

export function addToCart(gameId: string, lines: Line[]): { ok: true } | { ok: false; errors: string[] } {
  const game = requireGame(gameId);
  const errors = lines.flatMap((line, i) => {
    const check = validateLine(game, line);
    return check.ok ? [] : check.errors.map((e) => `Jogo ${String.fromCharCode(65 + i)}: ${e}`);
  });
  if (lines.length === 0) errors.push("Nenhum jogo para adicionar.");
  if (errors.length > 0) return { ok: false, errors };
  setState({ ...state, cart: [...state.cart, { id: newId(), gameId, lines }] });
  return { ok: true };
}

export function removeFromCart(itemId: string) {
  setState({ ...state, cart: state.cart.filter((item) => item.id !== itemId) });
}

export function updateProfile(patch: Partial<Profile>) {
  return enqueue(async () => {
    const changed = Object.keys(patch).join(", ");
    const next = await audited(
      { ...state, profile: { ...state.profile, ...patch } },
      [{ actor: "cliente", action: "perfil.atualizado", entity: "perfil", detail: `Campos: ${changed}` }],
    );
    setState(next);
  });
}

export function setScenarios(patch: { supplierScenario?: SupplierScenario; resultScenario?: ResultScenario }) {
  return enqueue(async () => {
    const detail = Object.entries(patch)
      .map(([key, value]) => `${key} = ${value}`)
      .join("; ");
    const next = await audited({ ...state, ...patch }, [
      { actor: "equipe", action: "simulador.cenario", entity: "simulador", detail },
    ]);
    setState(next);
  });
}

export interface CheckoutPreview {
  items: (OrderItem & { platformCutoffAt: string; gameName: string })[];
  totalMinor: number;
  gates: Gate[];
}

export function previewCheckout(s: DemoState, now: DateTime): CheckoutPreview {
  const items = s.cart.map((item) => {
    const game = requireGame(item.gameId);
    const slot = purchasableDraw(game, now);
    return {
      gameId: item.gameId,
      gameName: game.name,
      drawAt: slot.drawAt.toUTC().toISO() ?? "",
      platformCutoffAt: slot.platformCutoffAt.toUTC().toISO() ?? "",
      lines: item.lines,
      officialMinor: game.officialPriceMinor * item.lines.length,
      feeMinor: game.serviceFeeMinor * item.lines.length,
    };
  });
  const totalMinor = items.reduce((sum, item) => sum + item.officialMinor + item.feeMinor, 0);
  const gates = checkoutGates({
    countryCode: s.profile.countryCode,
    birthDate: s.profile.birthDate,
    kycStatus: s.profile.kycStatus,
    selfExcluded: s.profile.selfExcluded,
    spentTodayMinor: spentToday(s),
    dailyLimitMinor: s.profile.dailyLimitMinor,
    orderTotalMinor: totalMinor,
    now,
    cutoffs: items.map((item) => ({
      gameName: item.gameName,
      platformCutoffAt: DateTime.fromISO(item.platformCutoffAt),
    })),
  });
  return { items, totalMinor, gates };
}

export function checkout(): Promise<{ ok: true; orderId: string } | { ok: false; reason: string }> {
  return enqueue(async () => {
    const now = DateTime.now();
    const preview = previewCheckout(state, now);
    if (preview.items.length === 0) return { ok: false as const, reason: "O carrinho está vazio." };
    if (!allGatesPass(preview.gates)) {
      const failed = preview.gates.filter((g) => !g.passed).map((g) => g.label);
      setState(
        await audited(state, [
          { actor: "sistema", action: "checkout.bloqueado", entity: "carrinho", detail: failed.join("; ") },
        ]),
      );
      return { ok: false as const, reason: `Compra bloqueada: ${failed.join(", ")}.` };
    }

    const orderId = newId();
    const tickets: Ticket[] = [];
    for (const item of preview.items) {
      const game = requireGame(item.gameId);
      for (let i = 0; i < item.lines.length; i += LINES_PER_TICKET) {
        const lines = item.lines.slice(i, i + LINES_PER_TICKET);
        tickets.push({
          id: newId(),
          orderId,
          gameId: item.gameId,
          drawAt: item.drawAt,
          platformCutoffAt: item.platformCutoffAt,
          lines,
          officialMinor: game.officialPriceMinor * lines.length,
          feeMinor: game.serviceFeeMinor * lines.length,
          state: "paid",
          history: [{ state: "paid", at: nowIso(), note: "Pagamento confirmado pelo aviso do provedor (simulado)." }],
          scenario: state.supplierScenario,
          processedEvents: [],
        });
      }
    }

    const order: Order = {
      id: orderId,
      createdAt: nowIso(),
      items: preview.items.map(({ gameId, drawAt, lines, officialMinor, feeMinor }) => ({
        gameId,
        drawAt,
        lines,
        officialMinor,
        feeMinor,
      })),
      totalMinor: preview.totalMinor,
      status: "paid",
      ticketIds: tickets.map((t) => t.id),
    };

    let next: DemoState = {
      ...state,
      cart: [],
      orders: [order, ...state.orders],
      tickets: [...tickets, ...state.tickets],
      spending: { day: today(), spentMinor: spentToday(state) + preview.totalMinor },
    };
    next = post(next, `payment:${orderId}`, "payment", orderId, `Pagamento simulado do pedido ${shortId(orderId)}`, paymentEntries(preview.totalMinor));
    next = await audited(next, [
      {
        actor: "cliente",
        action: "pedido.criado",
        entity: `pedido ${shortId(orderId)}`,
        detail: `${tickets.length} bilhete(s), total ${formatMinor(preview.totalMinor)}`,
      },
      {
        actor: "sistema",
        action: "pagamento.confirmado",
        entity: `pedido ${shortId(orderId)}`,
        detail: "Aviso do provedor de pagamento com assinatura válida (simulado).",
      },
    ]);

    const submitted: Ticket[] = [];
    for (const ticket of tickets) {
      const sent = moveTicket(ticket, "submit", "Pedido de compra enviado ao fornecedor com chave de idempotência.");
      next = replaceTicket(next, sent);
      next = await audited(next, [
        {
          actor: "sistema",
          action: "bilhete.enviado",
          entity: `bilhete ${shortId(ticket.id)}`,
          detail: `Chave de idempotência ${shortId(ticket.id)}; cenário ${ticket.scenario}.`,
        },
      ]);
      submitted.push(sent);
    }
    setState(next);
    submitted.forEach(schedulePurchase);
    return { ok: true as const, orderId };
  });
}

export function handleSupplierEvent(ticketId: string, event: SupplierEvent) {
  return enqueue(async () => {
    const ticket = state.tickets.find((t) => t.id === ticketId);
    if (!ticket) return;
    const eventKey = `${event.type}:${event.supplierRef}`;
    const entity = `bilhete ${shortId(ticket.id)}`;

    if (ticket.processedEvents.includes(eventKey)) {
      setState(
        await audited(state, [
          { actor: "sistema", action: "evento.duplicado", entity, detail: `${event.type} já processado; ignorado.` },
        ]),
      );
      return;
    }

    const game = requireGame(ticket.gameId);
    let next: DemoState = state;
    let updated: Ticket = { ...ticket, processedEvents: [...ticket.processedEvents, eventKey] };

    if (event.type === "accepted") {
      updated = { ...updated, supplierRef: event.supplierRef };
      next = await audited(replaceTicket(next, updated), [
        { actor: "fornecedor (simulado)", action: "fornecedor.aceitou", entity, detail: `Referência ${event.supplierRef}.` },
      ]);
    }

    if (event.type === "purchase_reported") {
      if (updated.state !== "sent") {
        setState(
          await audited(state, [
            { actor: "sistema", action: "evento.fora_de_ordem", entity, detail: `Compra informada com o bilhete em "${updated.state}"; ignorado.` },
          ]),
        );
        return;
      }
      updated = moveTicket(updated, "supplier_reported", "O fornecedor informou a compra e enviou a evidência.");
      const svg = renderSimulatedTicketSvg({
        lotteryName: game.name,
        drawLabel: DateTime.fromISO(updated.drawAt).setZone(game.timezone).toFormat("dd/LL/yyyy HH:mm"),
        lines: event.lines,
        serial: event.serial,
        terminalAt: event.terminalAt,
        retailer: event.retailer,
      });
      const hash = await sha256Hex(svg);
      const check = compareEvidence(updated.lines, event.lines);
      const problems = [...check.problems];
      if (Date.parse(event.terminalAt) >= Date.parse(updated.platformCutoffAt)) {
        problems.push("Compra registrada depois do horário de corte.");
      }
      updated = {
        ...updated,
        supplierRef: event.supplierRef,
        serial: event.serial,
        terminalAt: event.terminalAt,
        retailer: event.retailer,
        evidenceSvg: svg,
        evidenceHash: hash,
        evidenceProblems: problems,
      };
      next = await audited(replaceTicket(next, updated), [
        { actor: "fornecedor (simulado)", action: "fornecedor.compra_informada", entity, detail: `Série ${event.serial}.` },
        { actor: "sistema", action: "evidencia.guardada", entity, detail: `SHA-256 ${hash.slice(0, 16)}…` },
      ]);
      if (problems.length === 0) {
        updated = moveTicket(updated, "evidence_ok", "Prova conferida: confirmação, imagem com hash e jogos iguais ao pedido.");
        next = replaceTicket(next, updated);
        next = post(next, `confirm:${ticket.id}`, "ticket_confirmed", ticket.id, `Bilhete ${shortId(ticket.id)} confirmado`, ticketConfirmedEntries(ticket.officialMinor, ticket.feeMinor));
        next = await audited(next, [{ actor: "sistema", action: "bilhete.confirmado", entity, detail: "Participa do sorteio." }]);
      } else {
        updated = moveTicket(updated, "evidence_mismatch", problems.join(" "));
        next = replaceTicket(next, updated);
        next = await audited(next, [{ actor: "sistema", action: "bilhete.em_revisao", entity, detail: problems.join(" ") }]);
      }
    }

    if (event.type === "purchase_failed") {
      if (updated.state !== "sent") return;
      updated = moveTicket(updated, "supplier_failed", event.reason);
      next = replaceTicket(next, updated);
      next = post(next, `refund:${ticket.id}`, "refund", ticket.id, `Reembolso do bilhete ${shortId(ticket.id)}`, refundEntries(ticket.officialMinor + ticket.feeMinor));
      next = await audited(next, [
        { actor: "fornecedor (simulado)", action: "fornecedor.falhou", entity, detail: event.reason },
        { actor: "sistema", action: "reembolso.automatico", entity, detail: formatMinor(ticket.officialMinor + ticket.feeMinor) },
      ]);
    }

    setState(refreshOrders(next));
  });
}

export function resolveReview(ticketId: string, approve: boolean) {
  return enqueue(async () => {
    const ticket = state.tickets.find((t) => t.id === ticketId);
    if (!ticket || ticket.state !== "review") return;
    const entity = `bilhete ${shortId(ticket.id)}`;
    let next: DemoState = state;
    if (approve) {
      const game = requireGame(ticket.gameId);
      const svg = renderSimulatedTicketSvg({
        lotteryName: game.name,
        drawLabel: DateTime.fromISO(ticket.drawAt).setZone(game.timezone).toFormat("dd/LL/yyyy HH:mm"),
        lines: ticket.lines,
        serial: ticket.serial ?? "0000-0000-0000",
        terminalAt: ticket.terminalAt ?? nowIso(),
        retailer: ticket.retailer ?? "Ponto de venda simulado",
      });
      const hash = await sha256Hex(svg);
      let updated = moveTicket(ticket, "review_resolved", "Fornecedor reenviou a evidência correta; conferência aprovada por duas pessoas (simulado).");
      updated = { ...updated, evidenceSvg: svg, evidenceHash: hash, evidenceProblems: [] };
      next = replaceTicket(next, updated);
      next = post(next, `confirm:${ticket.id}`, "ticket_confirmed", ticket.id, `Bilhete ${shortId(ticket.id)} confirmado após revisão`, ticketConfirmedEntries(ticket.officialMinor, ticket.feeMinor));
      next = await audited(next, [
        { actor: "equipe", action: "revisao.aprovada", entity, detail: `Nova evidência SHA-256 ${hash.slice(0, 16)}…` },
      ]);
    } else {
      const updated = moveTicket(ticket, "review_rejected", "Divergência não resolvida: reembolso integral.");
      next = replaceTicket(next, updated);
      next = post(next, `refund:${ticket.id}`, "refund", ticket.id, `Reembolso do bilhete ${shortId(ticket.id)}`, refundEntries(ticket.officialMinor + ticket.feeMinor));
      next = await audited(next, [
        { actor: "equipe", action: "revisao.reembolso", entity, detail: formatMinor(ticket.officialMinor + ticket.feeMinor) },
      ]);
    }
    setState(refreshOrders(next));
  });
}

async function settle(s: DemoState, draw: DrawRecord): Promise<DemoState> {
  const game = requireGame(draw.gameId);
  let next = s;
  let winners = 0;
  let total = 0;
  const confirmed = next.tickets.filter((t) => t.gameId === draw.gameId && t.state === "confirmed");
  for (const ticket of confirmed) {
    const prizes: TicketPrize[] = [];
    ticket.lines.forEach((line, lineIndex) => {
      const tier = prizeTierFor(game, countHits(line, draw.sourceA));
      if (tier) prizes.push({ lineIndex, tierCode: tier.code, amountMinor: prizeAmountMinor(game, tier) });
    });
    const amount = prizes.reduce((sum, p) => sum + p.amountMinor, 0);
    let updated: Ticket = { ...ticket, drawId: draw.id, prizes };
    if (amount > 0) {
      winners++;
      total += amount;
      updated = moveTicket(updated, "settled_won", `Prêmio de ${formatMinor(amount)} (simulado).`);
      next = replaceTicket(next, updated);
      next = post(next, `prize:${ticket.id}`, "prize", ticket.id, `Prêmio do bilhete ${shortId(ticket.id)}`, prizeEntries(amount));
    } else {
      updated = moveTicket(updated, "settled_lost", "Nenhuma faixa de prêmio.");
      next = replaceTicket(next, updated);
    }
  }
  next = { ...next, draws: next.draws.map((d) => (d.id === draw.id ? { ...d, settled: true } : d)) };
  return audited(next, [
    {
      actor: "sistema",
      action: "apuracao.concluida",
      entity: `sorteio ${shortId(draw.id)}`,
      detail: `${confirmed.length} bilhete(s), ${winners} premiado(s), total ${formatMinor(total)}.`,
    },
  ]);
}

export function runDraw(gameId: string): Promise<{ ok: boolean; message: string }> {
  return enqueue(async () => {
    const game = requireGame(gameId);
    const open = state.tickets.filter((t) => t.gameId === gameId && !isFinal(t.state));
    if (open.length === 0) return { ok: false, message: `Nenhum bilhete aberto da ${game.name}.` };

    let next: DemoState = state;
    for (const ticket of open.filter((t) => t.state !== "confirmed")) {
      const updated = moveTicket(ticket, "cutoff_passed", "Corte passou sem confirmação: não participa e é reembolsado.");
      next = replaceTicket(next, updated);
      next = post(next, `refund:${ticket.id}`, "refund", ticket.id, `Reembolso do bilhete ${shortId(ticket.id)}`, refundEntries(ticket.officialMinor + ticket.feeMinor));
      next = await audited(next, [
        { actor: "sistema", action: "corte.sem_confirmacao", entity: `bilhete ${shortId(ticket.id)}`, detail: "Reembolso integral automático." },
      ]);
    }

    const firstConfirmed = next.tickets.find((t) => t.gameId === gameId && t.state === "confirmed");
    const sourceA =
      next.resultScenario === "favoravel" && firstConfirmed
        ? favorableResult(game, firstConfirmed.lines[0])
        : drawResult(game, cryptoRandom);
    let sourceB: DrawResult = { main: [...sourceA.main], bonus: [...sourceA.bonus] };
    if (next.resultScenario === "fontes_divergentes") {
      do {
        sourceB = drawResult(game, cryptoRandom);
      } while (sameResult(sourceA, sourceB));
    }
    const draw: DrawRecord = {
      id: newId(),
      gameId,
      at: nowIso(),
      sourceA,
      sourceB,
      verified: sameResult(sourceA, sourceB),
      settled: false,
    };
    next = { ...next, draws: [draw, ...next.draws] };
    next = await audited(next, [
      {
        actor: "sistema",
        action: draw.verified ? "resultado.verificado" : "resultado.divergente",
        entity: `sorteio ${shortId(draw.id)}`,
        detail: draw.verified ? "Fontes A e B iguais." : "Fontes A e B diferentes: apuração suspensa.",
      },
    ]);
    if (draw.verified) next = await settle(next, draw);
    setState(refreshOrders(next));
    return {
      ok: draw.verified,
      message: draw.verified
        ? "Resultado verificado em duas fontes e apurado."
        : "As fontes discordam: a apuração fica suspensa até a conferência.",
    };
  });
}

export function recheckDraw(drawId: string) {
  return enqueue(async () => {
    const draw = state.draws.find((d) => d.id === drawId);
    if (!draw || draw.verified) return;
    const corrected: DrawRecord = { ...draw, sourceB: { ...draw.sourceA }, verified: true };
    let next: DemoState = { ...state, draws: state.draws.map((d) => (d.id === drawId ? corrected : d)) };
    next = await audited(next, [
      { actor: "equipe", action: "resultado.reverificado", entity: `sorteio ${shortId(drawId)}`, detail: "Segunda fonte corrigida; fontes iguais." },
    ]);
    next = await settle(next, corrected);
    setState(refreshOrders(next));
  });
}

export function resetDemo() {
  return enqueue(async () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignora
    }
    setState({ ...initialState(), hydrated: true });
  });
}
