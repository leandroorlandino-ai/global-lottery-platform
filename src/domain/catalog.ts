import type { Game } from "./games";

/**
 * Catálogo de DEMONSTRAÇÃO. As três loterias são fictícias: nomes, prêmios e
 * jackpots foram inventados. O catálogo real virá da LTech (perguntas L09 a L14)
 * e só entra depois da aprovação jurídica de cada loteria (decisão D3).
 */
export const GAMES: readonly Game[] = [
  {
    id: "mega-demo",
    slug: "mega-demo",
    name: "Mega Demo",
    origin: "Loteria fictícia no horário de Nova York",
    main: { size: 69, picks: 5, label: "Números" },
    bonus: { size: 26, picks: 1, label: "Bola Demo" },
    officialPriceMinor: 200,
    serviceFeeMinor: 150,
    currency: "USD",
    timezone: "America/New_York",
    drawWeekdays: [1, 3, 6],
    drawTime: "22:59",
    supplierCutoffMinutes: 120,
    platformMarginMinutes: 60,
    estimatedJackpotMinor: 8_700_000_000,
    prizeTiers: [
      { code: "5+1", main: 5, bonus: 1, kind: "jackpot" },
      { code: "5+0", main: 5, bonus: 0, kind: "fixed", amountMinor: 50_000_000 },
      { code: "4+1", main: 4, bonus: 1, kind: "fixed", amountMinor: 1_000_000 },
      { code: "4+0", main: 4, bonus: 0, kind: "fixed", amountMinor: 20_000 },
      { code: "3+1", main: 3, bonus: 1, kind: "fixed", amountMinor: 10_000 },
      { code: "3+0", main: 3, bonus: 0, kind: "fixed", amountMinor: 1_000 },
      { code: "2+1", main: 2, bonus: 1, kind: "fixed", amountMinor: 800 },
      { code: "1+1", main: 1, bonus: 1, kind: "fixed", amountMinor: 500 },
      { code: "0+1", main: 0, bonus: 1, kind: "fixed", amountMinor: 300 },
    ],
  },
  {
    id: "euro-demo",
    slug: "euro-demo",
    name: "Euro Demo",
    origin: "Loteria fictícia no horário de Paris",
    main: { size: 50, picks: 5, label: "Números" },
    bonus: { size: 12, picks: 2, label: "Estrelas Demo" },
    officialPriceMinor: 300,
    serviceFeeMinor: 150,
    currency: "USD",
    timezone: "Europe/Paris",
    drawWeekdays: [2, 5],
    drawTime: "21:00",
    supplierCutoffMinutes: 180,
    platformMarginMinutes: 60,
    estimatedJackpotMinor: 5_400_000_000,
    prizeTiers: [
      { code: "5+2", main: 5, bonus: 2, kind: "jackpot" },
      { code: "5+1", main: 5, bonus: 1, kind: "fixed", amountMinor: 20_000_000 },
      { code: "5+0", main: 5, bonus: 0, kind: "fixed", amountMinor: 4_000_000 },
      { code: "4+2", main: 4, bonus: 2, kind: "fixed", amountMinor: 150_000 },
      { code: "4+1", main: 4, bonus: 1, kind: "fixed", amountMinor: 15_000 },
      { code: "4+0", main: 4, bonus: 0, kind: "fixed", amountMinor: 6_000 },
      { code: "3+2", main: 3, bonus: 2, kind: "fixed", amountMinor: 5_000 },
      { code: "3+1", main: 3, bonus: 1, kind: "fixed", amountMinor: 1_200 },
      { code: "3+0", main: 3, bonus: 0, kind: "fixed", amountMinor: 1_000 },
      { code: "2+2", main: 2, bonus: 2, kind: "fixed", amountMinor: 1_000 },
      { code: "2+1", main: 2, bonus: 1, kind: "fixed", amountMinor: 600 },
      { code: "1+2", main: 1, bonus: 2, kind: "fixed", amountMinor: 800 },
      { code: "2+0", main: 2, bonus: 0, kind: "fixed", amountMinor: 400 },
    ],
  },
  {
    id: "seis-demo",
    slug: "seis-demo",
    name: "Seis Demo",
    origin: "Loteria fictícia no horário de Toronto",
    main: { size: 49, picks: 6, label: "Números" },
    officialPriceMinor: 300,
    serviceFeeMinor: 100,
    currency: "USD",
    timezone: "America/Toronto",
    drawWeekdays: [3, 6],
    drawTime: "22:30",
    supplierCutoffMinutes: 90,
    platformMarginMinutes: 45,
    estimatedJackpotMinor: 900_000_000,
    prizeTiers: [
      { code: "6", main: 6, bonus: 0, kind: "jackpot" },
      { code: "5", main: 5, bonus: 0, kind: "fixed", amountMinor: 200_000 },
      { code: "4", main: 4, bonus: 0, kind: "fixed", amountMinor: 8_000 },
      { code: "3", main: 3, bonus: 0, kind: "fixed", amountMinor: 1_000 },
      { code: "2", main: 2, bonus: 0, kind: "fixed", amountMinor: 300 },
    ],
  },
];

export function getGame(idOrSlug: string): Game | undefined {
  return GAMES.find((g) => g.id === idOrSlug || g.slug === idOrSlug);
}

export function requireGame(idOrSlug: string): Game {
  const game = getGame(idOrSlug);
  if (!game) throw new Error(`Loteria desconhecida: ${idOrSlug}`);
  return game;
}

/** Linhas impressas por bilhete físico na demonstração. */
export const LINES_PER_TICKET = 5;
/** Limite de jogos por item do carrinho na demonstração. */
export const MAX_LINES_PER_ITEM = 10;
