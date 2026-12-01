import { describe, expect, it } from "vitest";
import { appendAudit, verifyChain, type AuditEntry } from "./audit";
import {
  assertBalanced,
  balances,
  paymentEntries,
  postTransaction,
  prizeEntries,
  refundEntries,
  ticketConfirmedEntries,
  trialBalance,
  UnbalancedTransactionError,
  type LedgerTx,
} from "./ledger";
import { compareEvidence, renderSimulatedTicketSvg } from "./supplier/evidence";
import { createSimulator, supplierRefFor } from "./supplier/simulator";

const tx = (id: string, kind: LedgerTx["kind"], entries: LedgerTx["entries"]): LedgerTx => ({
  id,
  idempotencyKey: id,
  kind,
  reference: "pedido-1",
  description: id,
  at: "2026-12-01T12:00:00.000Z",
  entries,
});

describe("razão contábil em partidas dobradas", () => {
  it("recusa transação que não soma zero", () => {
    expect(() =>
      assertBalanced([
        { account: "psp_clearing", amountMinor: 700 },
        { account: "customer_awaiting_purchase", amountMinor: -600 },
      ]),
    ).toThrow(UnbalancedTransactionError);
  });

  it("um pedido com um bilhete confirmado e outro reembolsado fecha em zero", () => {
    let ledger: LedgerTx[] = [];
    ledger = postTransaction(ledger, tx("pagamento", "payment", paymentEntries(700)));
    ledger = postTransaction(ledger, tx("confirmado", "ticket_confirmed", ticketConfirmedEntries(200, 150)));
    ledger = postTransaction(ledger, tx("reembolso", "refund", refundEntries(350)));
    ledger = postTransaction(ledger, tx("premio", "prize", prizeEntries(1_000_000)));
    expect(trialBalance(ledger)).toBe(0);
    const b = balances(ledger);
    expect(b.customer_awaiting_purchase).toBe(0);
    expect(b.supplier_payable).toBe(-200);
    expect(b.platform_revenue).toBe(-150);
    expect(b.psp_clearing).toBe(350);
    expect(b.customer_prize_balance).toBe(-1_000_000);
  });

  it("repetir a mesma chave de idempotência não duplica o lançamento", () => {
    let ledger: LedgerTx[] = [];
    ledger = postTransaction(ledger, tx("pagamento", "payment", paymentEntries(700)));
    ledger = postTransaction(ledger, tx("pagamento", "payment", paymentEntries(700)));
    expect(ledger).toHaveLength(1);
  });
});

describe("trilha de auditoria encadeada", () => {
  async function sampleLog(): Promise<AuditEntry[]> {
    let log: AuditEntry[] = [];
    log = await appendAudit(log, { at: "t1", actor: "cliente", action: "pedido.criado", entity: "pedido-1", detail: "US$ 7,00" });
    log = await appendAudit(log, { at: "t2", actor: "sistema", action: "bilhete.enviado", entity: "bilhete-1", detail: "" });
    log = await appendAudit(log, { at: "t3", actor: "equipe", action: "revisao.aprovada", entity: "bilhete-1", detail: "" });
    return log;
  }

  it("uma trilha íntegra passa na verificação", async () => {
    expect(await verifyChain(await sampleLog())).toEqual({ ok: true, count: 3 });
  });

  it("alterar um registro antigo é detectado", async () => {
    const log = await sampleLog();
    log[0] = { ...log[0], detail: "US$ 1,00" };
    const check = await verifyChain(log);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.brokenAt).toBe(1);
  });

  it("apagar um registro do meio é detectado", async () => {
    const log = await sampleLog();
    const check = await verifyChain([log[0], log[2]]);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.brokenAt).toBe(3);
  });
});

describe("simulador de fornecedor e prova de compra", () => {
  const request = {
    idempotencyKey: "bilhete-1",
    ticketId: "bilhete-1",
    gameId: "mega-demo",
    drawAt: "2026-12-03T03:59:00.000Z",
    lines: [{ main: [3, 9, 21, 40, 66], bonus: [12], quickPick: false }],
  };

  it("a mesma chave gera sempre a mesma referência (reenvio não cria outra compra)", () => {
    expect(supplierRefFor("bilhete-1")).toBe(supplierRefFor("bilhete-1"));
    expect(supplierRefFor("bilhete-1")).not.toBe(supplierRefFor("bilhete-2"));
  });

  it("no cenário normal, a evidência confere com o pedido", () => {
    const events = createSimulator("normal", 69, () => 0).requestPurchase(request);
    const report = events.find((e) => e.event.type === "purchase_reported")?.event;
    expect(report?.type).toBe("purchase_reported");
    if (report?.type === "purchase_reported") {
      expect(compareEvidence(request.lines, report.lines).ok).toBe(true);
    }
  });

  it("no cenário de divergência, a conferência aponta o problema", () => {
    const events = createSimulator("divergencia", 69, () => 0).requestPurchase(request);
    const report = events.find((e) => e.event.type === "purchase_reported")?.event;
    if (report?.type !== "purchase_reported") throw new Error("esperava relato de compra");
    const check = compareEvidence(request.lines, report.lines);
    expect(check.ok).toBe(false);
    expect(check.problems[0]).toContain("Jogo A");
  });

  it("no cenário sem resposta, nenhuma compra é relatada", () => {
    const events = createSimulator("sem_resposta", 69).requestPurchase(request);
    expect(events.map((e) => e.event.type)).toEqual(["accepted"]);
  });

  it("toda imagem do simulador sai marcada como SIMULAÇÃO", () => {
    const svg = renderSimulatedTicketSvg({
      lotteryName: "Mega <Demo>",
      drawLabel: "03/12",
      lines: request.lines,
      serial: "1234-5678-9012",
      terminalAt: "2026-12-01T12:00:00.000Z",
      retailer: "Ponto simulado",
    });
    expect(svg).toContain("SIMULAÇÃO");
    expect(svg).toContain("NÃO É BILHETE");
    expect(svg).toContain("MEGA &lt;DEMO&gt;");
  });
});
