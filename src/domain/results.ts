import type { Game, Line, PrizeTier } from "./games";
import { pickUnique, type Random } from "./rng";

export interface DrawResult {
  main: number[];
  bonus: number[];
}

export function drawResult(game: Game, random: Random): DrawResult {
  return {
    main: pickUnique(game.main.size, game.main.picks, random),
    bonus: game.bonus ? pickUnique(game.bonus.size, game.bonus.picks, random) : [],
  };
}

/** Resultado só vale quando duas fontes independentes concordam. */
export function sameResult(a: DrawResult, b: DrawResult): boolean {
  const sort = (xs: number[]) => [...xs].sort((x, y) => x - y).join(",");
  return sort(a.main) === sort(b.main) && sort(a.bonus) === sort(b.bonus);
}

export interface Hits {
  main: number;
  bonus: number;
}

export function countHits(line: Line, result: DrawResult): Hits {
  return {
    main: line.main.filter((n) => result.main.includes(n)).length,
    bonus: line.bonus.filter((n) => result.bonus.includes(n)).length,
  };
}

export function prizeTierFor(game: Game, hits: Hits): PrizeTier | null {
  return game.prizeTiers.find((tier) => tier.main === hits.main && tier.bonus === hits.bonus) ?? null;
}

export function prizeAmountMinor(game: Game, tier: PrizeTier): number {
  return tier.kind === "jackpot" ? game.estimatedJackpotMinor : (tier.amountMinor ?? 0);
}

/**
 * Cenário "resultado favorável" da demonstração: acerta todos os números
 * principais menos um e mantém os extras. Gera um prêmio intermediário,
 * para mostrar o fluxo de crédito sem simular um jackpot.
 */
export function favorableResult(game: Game, line: Line): DrawResult {
  const keep = [...line.main].sort((a, b) => a - b).slice(0, game.main.picks - 1);
  let extra = 1;
  while (line.main.includes(extra) || keep.includes(extra)) extra++;
  return {
    main: [...keep, extra].sort((a, b) => a - b),
    bonus: [...line.bonus].sort((a, b) => a - b),
  };
}
