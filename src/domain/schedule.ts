import { DateTime } from "luxon";
import type { Game } from "./games";

export interface DrawSlot {
  drawAt: DateTime;
  supplierCutoffAt: DateTime;
  /** Corte da plataforma: corte da LTech menos a margem de segurança. */
  platformCutoffAt: DateTime;
}

/**
 * Próximos sorteios de um jogo. O cálculo é feito no fuso oficial da loteria,
 * para que o horário de verão mude o horário em UTC, nunca o horário local.
 */
export function nextDraws(game: Game, now: DateTime, count = 2): DrawSlot[] {
  const [hour, minute] = game.drawTime.split(":").map(Number);
  const localToday = now.setZone(game.timezone).startOf("day");
  const slots: DrawSlot[] = [];
  for (let offset = 0; offset < 28 && slots.length < count; offset++) {
    const day = localToday.plus({ days: offset });
    if (!game.drawWeekdays.includes(day.weekday)) continue;
    const drawAt = day.set({ hour, minute, second: 0, millisecond: 0 });
    if (drawAt.toMillis() <= now.toMillis()) continue;
    const supplierCutoffAt = drawAt.minus({ minutes: game.supplierCutoffMinutes });
    const platformCutoffAt = supplierCutoffAt.minus({ minutes: game.platformMarginMinutes });
    slots.push({ drawAt, supplierCutoffAt, platformCutoffAt });
  }
  return slots;
}

/** Sorteio que ainda aceita compras: o primeiro cujo corte da plataforma não passou. */
export function purchasableDraw(game: Game, now: DateTime): DrawSlot {
  const slots = nextDraws(game, now, 3);
  const open = slots.find((slot) => now.toMillis() < slot.platformCutoffAt.toMillis());
  if (!open) throw new Error(`Nenhum sorteio aberto encontrado para ${game.name}.`);
  return open;
}

export function formatInZone(dt: DateTime, zone: string): string {
  return dt.setZone(zone).setLocale("pt-BR").toFormat("ccc, dd/LL 'às' HH:mm");
}

/** Ex.: "Qua 02/12 às 21:59", no fuso de quem está vendo. */
export function formatLocal(dt: DateTime): string {
  const local = dt.toLocal().setLocale("pt-BR");
  const weekday = local.toFormat("ccc").replace(".", "");
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${local.toFormat("dd/LL 'às' HH:mm")}`;
}
