import { DateTime } from "luxon";
import type { Line } from "@/domain/games";

export function localDateTime(iso: string): string {
  return DateTime.fromISO(iso).toLocal().setLocale("pt-BR").toFormat("dd/LL 'às' HH:mm");
}

/** Ex.: "Qui 03/12 às 00:59", no fuso do aparelho de quem está vendo. */
export function localWeekdayTime(dt: DateTime): string {
  const local = dt.toLocal().setLocale("pt-BR");
  const weekday = local.toFormat("ccc").replace(".", "");
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${local.toFormat("dd/LL 'às' HH:mm")}`;
}

export function compactUsd(amountMinor: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 0,
  }).format(amountMinor / 100);
}

export const two = (n: number) => String(n).padStart(2, "0");

export function lineText(line: Line): string {
  const main = [...line.main].sort((a, b) => a - b).map(two).join(" ");
  const bonus = [...line.bonus].sort((a, b) => a - b).map(two).join(" ");
  return bonus ? `${main} + ${bonus}` : main;
}

export const letter = (index: number) => String.fromCharCode(65 + index);
