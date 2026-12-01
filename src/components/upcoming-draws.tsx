"use client";

import { DateTime } from "luxon";
import Link from "next/link";
import { useMemo } from "react";
import { GAMES } from "@/domain/catalog";
import { linePriceMinor, matrixLabel } from "@/domain/games";
import { checkJurisdiction } from "@/domain/jurisdictions";
import { formatMinor } from "@/domain/money";
import { purchasableDraw } from "@/domain/schedule";
import { compactUsd, localWeekdayTime } from "@/lib/format";
import { useNowMs } from "@/state/clock";
import { useDemoState } from "@/state/store";

export function UpcomingDraws() {
  const nowMs = useNowMs();
  const { profile } = useDemoState();
  const country = checkJurisdiction(profile.countryCode);
  const rows = useMemo(() => {
    if (nowMs === null) return null;
    const now = DateTime.fromMillis(nowMs);
    return GAMES.map((game) => ({ game, slot: purchasableDraw(game, now) }));
  }, [nowMs]);

  return (
    <div>
      {!country.allowed && (
        <p role="status" className="mb-6 rounded-md border border-amber/30 bg-amber-wash px-4 py-3 text-amber">
          Compras indisponíveis para {country.jurisdiction?.name ?? "este país"}: {country.reason}{" "}
          <Link href="/bloqueado" className="font-semibold underline">
            Entenda
          </Link>
        </p>
      )}
      <ul className="border-t-2 border-ink">
        {GAMES.map((game) => {
          const slot = rows?.find((row) => row.game.id === game.id)?.slot;
          return (
            <li
              key={game.id}
              className="grid gap-x-6 gap-y-2 border-b border-rule py-5 md:grid-cols-[1.3fr_1.1fr_1.1fr_0.8fr_auto] md:items-center"
            >
              <div>
                <p className="wide text-xl font-extrabold">{game.name}</p>
                <p className="text-sm text-ink-soft">{matrixLabel(game)}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">Sorteio</p>
                <p>{slot ? localWeekdayTime(slot.drawAt) : "…"}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">Vendas até</p>
                <p>{slot ? localWeekdayTime(slot.platformCutoffAt) : "…"}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">Jackpot fictício</p>
                <p className="font-semibold">{compactUsd(game.estimatedJackpotMinor)}</p>
              </div>
              <div className="flex items-center gap-4 md:justify-end">
                {country.allowed && (
                  <span className="text-sm text-ink-soft">{formatMinor(linePriceMinor(game), game.currency)} por jogo</span>
                )}
                <Link href={`/loterias/${game.slug}`} className="btn-secondary px-4 py-2">
                  {country.allowed ? "Jogar" : "Ver regras"}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-ink-soft">Horários no fuso do seu aparelho.</p>
    </div>
  );
}
