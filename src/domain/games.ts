import type { Currency } from "./money";
import { cryptoRandom, pickUnique, type Random } from "./rng";

export interface Pool {
  /** Quantidade de números no volante (ex.: 69). */
  size: number;
  /** Quantos números o jogador escolhe (ex.: 5). */
  picks: number;
  /** Nome exibido ao jogador. */
  label: string;
}

export interface PrizeTier {
  code: string;
  main: number;
  bonus: number;
  kind: "jackpot" | "fixed";
  amountMinor?: number;
}

export interface Game {
  id: string;
  slug: string;
  name: string;
  /** Descrição curta da origem fictícia do jogo. */
  origin: string;
  main: Pool;
  bonus?: Pool;
  officialPriceMinor: number;
  serviceFeeMinor: number;
  currency: Currency;
  /** Fuso oficial (IANA) em que os sorteios acontecem. */
  timezone: string;
  /** Dias de sorteio, 1 = segunda ... 7 = domingo. */
  drawWeekdays: number[];
  /** Hora local do sorteio, "HH:mm". */
  drawTime: string;
  supplierCutoffMinutes: number;
  platformMarginMinutes: number;
  estimatedJackpotMinor: number;
  prizeTiers: PrizeTier[];
}

export interface Line {
  main: number[];
  bonus: number[];
  quickPick: boolean;
}

export type LineValidation = { ok: true } | { ok: false; errors: string[] };

export function validateLine(game: Game, line: Line): LineValidation {
  const errors: string[] = [];
  checkPool(errors, game.main, line.main);
  if (game.bonus) {
    checkPool(errors, game.bonus, line.bonus);
  } else if (line.bonus.length > 0) {
    errors.push("Este jogo não tem números extras.");
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true };
}

function checkPool(errors: string[], pool: Pool, numbers: number[]) {
  if (numbers.length !== pool.picks) {
    errors.push(`${pool.label}: escolha ${pool.picks} (marcados: ${numbers.length}).`);
  }
  for (const n of numbers) {
    if (!Number.isInteger(n) || n < 1 || n > pool.size) {
      errors.push(`${pool.label}: ${n} está fora do intervalo de 1 a ${pool.size}.`);
    }
  }
  if (new Set(numbers).size !== numbers.length) {
    errors.push(`${pool.label}: há números repetidos.`);
  }
}

export function quickPick(game: Game, random: Random = cryptoRandom): Line {
  return {
    main: pickUnique(game.main.size, game.main.picks, random),
    bonus: game.bonus ? pickUnique(game.bonus.size, game.bonus.picks, random) : [],
    quickPick: true,
  };
}

export function emptyLine(): Line {
  return { main: [], bonus: [], quickPick: false };
}

export function sortedLine(line: Line): Line {
  return {
    ...line,
    main: [...line.main].sort((a, b) => a - b),
    bonus: [...line.bonus].sort((a, b) => a - b),
  };
}

export function linePriceMinor(game: Game): number {
  return game.officialPriceMinor + game.serviceFeeMinor;
}

export function matrixLabel(game: Game): string {
  const main = `${game.main.picks} de ${game.main.size}`;
  return game.bonus ? `${main} + ${game.bonus.picks} de ${game.bonus.size}` : main;
}

export function sameLine(a: Line, b: Line): boolean {
  const x = sortedLine(a);
  const y = sortedLine(b);
  return (
    x.main.length === y.main.length &&
    x.bonus.length === y.bonus.length &&
    x.main.every((n, i) => n === y.main[i]) &&
    x.bonus.every((n, i) => n === y.bonus[i])
  );
}
