import { describe, expect, it } from "vitest";
import { GAMES, requireGame } from "./catalog";
import { linePriceMinor, matrixLabel, quickPick, sameLine, validateLine } from "./games";
import { formatMinor, money, multiplyMoney } from "./money";
import { seededRandom } from "./rng";

const mega = requireGame("mega-demo");
const seis = requireGame("seis-demo");

describe("validação de jogos", () => {
  it("aceita um jogo completo e correto", () => {
    expect(validateLine(mega, { main: [1, 2, 3, 4, 69], bonus: [26], quickPick: false })).toEqual({ ok: true });
  });

  it("recusa números faltando, repetidos ou fora do intervalo", () => {
    const result = validateLine(mega, { main: [1, 1, 70], bonus: [0], quickPick: false });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(" ")).toContain("escolha 5");
      expect(result.errors.join(" ")).toContain("70 está fora");
      expect(result.errors.join(" ")).toContain("repetidos");
      expect(result.errors.join(" ")).toContain("0 está fora");
    }
  });

  it("recusa números extras em jogo que não tem extras", () => {
    const result = validateLine(seis, { main: [1, 2, 3, 4, 5, 6], bonus: [7], quickPick: false });
    expect(result.ok).toBe(false);
  });

  it("a surpresinha sempre gera jogos válidos em todas as loterias", () => {
    const random = seededRandom(42);
    for (const game of GAMES) {
      for (let i = 0; i < 200; i++) {
        expect(validateLine(game, quickPick(game, random))).toEqual({ ok: true });
      }
    }
  });

  it("compara jogos sem depender da ordem dos números", () => {
    expect(
      sameLine({ main: [5, 4, 3, 2, 1], bonus: [9], quickPick: true }, { main: [1, 2, 3, 4, 5], bonus: [9], quickPick: false }),
    ).toBe(true);
  });

  it("descreve a matriz do jogo", () => {
    expect(matrixLabel(mega)).toBe("5 de 69 + 1 de 26");
    expect(matrixLabel(seis)).toBe("6 de 49");
  });
});

describe("dinheiro em centavos inteiros", () => {
  it("recusa valores decimais", () => {
    expect(() => money(1.5)).toThrow();
  });

  it("preço por jogo = preço oficial + taxa de serviço", () => {
    expect(linePriceMinor(mega)).toBe(350);
    expect(multiplyMoney(money(linePriceMinor(mega)), 3).amountMinor).toBe(1050);
  });

  it("formata em reais do Brasil a partir dos centavos", () => {
    expect(formatMinor(350)).toMatch(/US\$\s?3,50/);
  });
});
