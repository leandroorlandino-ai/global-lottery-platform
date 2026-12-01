import { DateTime } from "luxon";
import { describe, expect, it } from "vitest";
import { requireGame } from "./catalog";
import { nextDraws, purchasableDraw } from "./schedule";

const mega = requireGame("mega-demo"); // seg, qua, sáb às 22:59 em Nova York
const euro = requireGame("euro-demo"); // ter e sex às 21:00 em Paris

describe("calendário de sorteios e horário de verão", () => {
  it("mantém 22:59 em Nova York quando o horário de verão começa (8/3/2026)", () => {
    const now = DateTime.fromISO("2026-03-07T12:00:00Z");
    const [first, second] = nextDraws(mega, now, 2);
    // Sábado 7/3, ainda horário padrão (UTC-5)
    expect(first.drawAt.toUTC().toISO()).toBe("2026-03-08T03:59:00.000Z");
    // Segunda 9/3, já horário de verão (UTC-4)
    expect(second.drawAt.toUTC().toISO()).toBe("2026-03-10T02:59:00.000Z");
    expect(second.drawAt.setZone("America/New_York").toFormat("HH:mm")).toBe("22:59");
  });

  it("mantém 21:00 em Paris quando o horário de verão europeu começa (29/3/2026)", () => {
    const now = DateTime.fromISO("2026-03-26T12:00:00Z");
    const [friday, tuesday] = nextDraws(euro, now, 2);
    expect(friday.drawAt.toUTC().toISO()).toBe("2026-03-27T20:00:00.000Z");
    expect(tuesday.drawAt.toUTC().toISO()).toBe("2026-03-31T19:00:00.000Z");
  });

  it("corte da plataforma = sorteio - corte do fornecedor - margem", () => {
    const now = DateTime.fromISO("2026-03-07T12:00:00Z");
    const [slot] = nextDraws(mega, now, 1);
    const minutes = slot.drawAt.diff(slot.platformCutoffAt, "minutes").minutes;
    expect(minutes).toBe(mega.supplierCutoffMinutes + mega.platformMarginMinutes);
  });

  it("depois do corte, a venda passa para o sorteio seguinte", () => {
    // Sábado 7/3 às 20:30 em Nova York: depois do corte (19:59), antes do sorteio (22:59)
    const now = DateTime.fromISO("2026-03-07T20:30:00", { zone: "America/New_York" });
    const slot = purchasableDraw(mega, now);
    expect(slot.drawAt.setZone("America/New_York").toISODate()).toBe("2026-03-09");
  });
});
