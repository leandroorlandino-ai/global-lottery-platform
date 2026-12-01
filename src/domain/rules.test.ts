import { DateTime } from "luxon";
import { describe, expect, it } from "vitest";
import { requireGame } from "./catalog";
import { allGatesPass, checkoutGates, type CheckoutContext } from "./compliance";
import { assertSafeEnvironment, findLiveSecrets } from "./env-guard";
import { checkJurisdiction } from "./jurisdictions";
import { countHits, favorableResult, prizeAmountMinor, prizeTierFor, sameResult } from "./results";
import { canApply, InvalidTransitionError, nextState, participatesInDraw } from "./ticket-state";

describe("jurisdições: nega por padrão", () => {
  it("bloqueia o Brasil até aprovação jurídica expressa", () => {
    const check = checkJurisdiction("BR");
    expect(check.allowed).toBe(false);
    expect(check.reason).toContain("aprovação jurídica");
  });

  it("bloqueia país sem cadastro", () => {
    expect(checkJurisdiction("FR").allowed).toBe(false);
  });

  it("libera só o país fictício da demonstração", () => {
    expect(checkJurisdiction("XD").allowed).toBe(true);
  });
});

describe("portões do checkout", () => {
  const now = DateTime.fromISO("2026-12-01T12:00:00Z");
  const base: CheckoutContext = {
    countryCode: "XD",
    birthDate: "1990-05-10",
    kycStatus: "approved",
    selfExcluded: false,
    spentTodayMinor: 0,
    dailyLimitMinor: 10_000,
    orderTotalMinor: 700,
    now,
    cutoffs: [{ gameName: "Mega Demo", platformCutoffAt: now.plus({ hours: 5 }) }],
  };

  it("aprova quando tudo está em ordem", () => {
    expect(allGatesPass(checkoutGates(base))).toBe(true);
  });

  it.each([
    ["jurisdiction", { countryCode: "BR" }],
    ["age", { birthDate: "2010-01-01" }],
    ["kyc", { kycStatus: "pending" as const }],
    ["self_exclusion", { selfExcluded: true }],
    ["limit", { spentTodayMinor: 9_500 }],
    ["cutoff", { cutoffs: [{ gameName: "Mega Demo", platformCutoffAt: now.minus({ minutes: 1 }) }] }],
  ])("reprova o portão %s", (gateId, patch) => {
    const gates = checkoutGates({ ...base, ...patch });
    expect(allGatesPass(gates)).toBe(false);
    expect(gates.find((g) => g.id === gateId)?.passed).toBe(false);
  });
});

describe("máquina de estados do bilhete", () => {
  it("segue o caminho feliz até Confirmado", () => {
    let state = nextState("paid", "submit");
    state = nextState(state, "supplier_reported");
    state = nextState(state, "evidence_ok");
    expect(state).toBe("confirmed");
    expect(participatesInDraw(state)).toBe(true);
  });

  it("nunca confirma sem passar pela conferência", () => {
    expect(canApply("sent", "evidence_ok")).toBe(false);
    expect(() => nextState("paid", "evidence_ok")).toThrow(InvalidTransitionError);
  });

  it("o corte reembolsa qualquer bilhete ainda não confirmado", () => {
    for (const state of ["paid", "sent", "checking", "review"] as const) {
      expect(nextState(state, "cutoff_passed")).toBe("refunded");
    }
    expect(canApply("confirmed", "cutoff_passed")).toBe(false);
  });

  it("divergência vai para revisão, nunca direto para confirmado", () => {
    expect(nextState("checking", "evidence_mismatch")).toBe("review");
  });
});

describe("resultados e prêmios", () => {
  const mega = requireGame("mega-demo");

  it("resultado só vale com duas fontes iguais", () => {
    expect(sameResult({ main: [1, 2, 3, 4, 5], bonus: [6] }, { main: [5, 4, 3, 2, 1], bonus: [6] })).toBe(true);
    expect(sameResult({ main: [1, 2, 3, 4, 5], bonus: [6] }, { main: [1, 2, 3, 4, 5], bonus: [7] })).toBe(false);
  });

  it("calcula acertos e faixa de prêmio", () => {
    const line = { main: [3, 9, 21, 40, 66], bonus: [12], quickPick: false };
    const hits = countHits(line, { main: [3, 9, 21, 40, 1], bonus: [12] });
    expect(hits).toEqual({ main: 4, bonus: 1 });
    const tier = prizeTierFor(mega, hits);
    expect(tier?.code).toBe("4+1");
    expect(prizeAmountMinor(mega, tier!)).toBe(1_000_000);
  });

  it("o cenário favorável gera prêmio intermediário, não jackpot", () => {
    const line = { main: [3, 9, 21, 40, 66], bonus: [12], quickPick: false };
    const hits = countHits(line, favorableResult(mega, line));
    expect(hits).toEqual({ main: 4, bonus: 1 });
  });
});

describe("trava de ambiente", () => {
  it("bloqueia o build se alguém marcar o ambiente como produção", () => {
    expect(() => assertSafeEnvironment({ APP_ENV: "production" })).toThrow(/Portão 4/);
  });

  it("bloqueia chave real de pagamento fora da produção", () => {
    const env = { PAYMENT_KEY: "sk_live_abcdefgh12345678" };
    expect(findLiveSecrets(env)).toEqual(["PAYMENT_KEY"]);
    expect(() => assertSafeEnvironment(env)).toThrow(/Chave real/);
  });

  it("aceita chaves de teste", () => {
    expect(() => assertSafeEnvironment({ PAYMENT_KEY: "sk_test_abcdefgh12345678" })).not.toThrow();
  });
});
