"use client";

import { DateTime } from "luxon";
import Link from "next/link";
import { useMemo, useState } from "react";
import { MAX_LINES_PER_ITEM, requireGame } from "@/domain/catalog";
import { emptyLine, linePriceMinor, quickPick, validateLine, type Line, type Pool } from "@/domain/games";
import { checkJurisdiction } from "@/domain/jurisdictions";
import { formatMinor } from "@/domain/money";
import { purchasableDraw } from "@/domain/schedule";
import { letter, localWeekdayTime } from "@/lib/format";
import { useNowMs } from "@/state/clock";
import { addToCart, useDemoState } from "@/state/store";

function NumberGrid({
  pool,
  selected,
  tone,
  onToggle,
}: {
  pool: Pool;
  selected: number[];
  tone: "main" | "bonus";
  onToggle: (n: number) => void;
}) {
  const full = selected.length >= pool.picks;
  return (
    <fieldset>
      <legend className="mb-3 flex w-full items-baseline justify-between gap-4">
        <span className="font-bold">{pool.label}</span>
        <span className="text-sm text-ink-soft" aria-live="polite">
          {selected.length} de {pool.picks} marcados
        </span>
      </legend>
      <div className="grid grid-cols-10 gap-1.5">
        {Array.from({ length: pool.size }, (_, i) => i + 1).map((n) => {
          const on = selected.includes(n);
          return (
            <button
              key={n}
              type="button"
              aria-pressed={on}
              aria-label={`${pool.label} ${n}`}
              disabled={!on && full}
              onClick={() => onToggle(n)}
              className={[
                "aspect-square rounded-[3px] border text-[0.8rem] font-semibold tabular-nums",
                on
                  ? tone === "main"
                    ? "border-green bg-green text-white"
                    : "border-ink bg-ink text-white"
                  : "border-green/35 bg-white text-green-deep hover:border-green disabled:cursor-not-allowed disabled:opacity-35",
              ].join(" ")}
            >
              {n}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Playslip({ gameId }: { gameId: string }) {
  const game = requireGame(gameId);
  const nowMs = useNowMs();
  const state = useDemoState();
  const country = checkJurisdiction(state.profile.countryCode);
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const slot = useMemo(
    () => (nowMs === null ? null : purchasableDraw(game, DateTime.fromMillis(nowMs))),
    [game, nowMs],
  );

  const line = lines[active];
  const complete = lines.map((l) => validateLine(game, l).ok);
  const allComplete = complete.every(Boolean);
  const unit = linePriceMinor(game);

  function updateLine(next: Line) {
    setLines(lines.map((l, i) => (i === active ? next : l)));
    setMessage(null);
  }

  function toggle(kind: "main" | "bonus", n: number) {
    const current = line[kind];
    const next = current.includes(n) ? current.filter((x) => x !== n) : [...current, n];
    updateLine({ ...line, [kind]: next, quickPick: false });
  }

  function addLine() {
    if (lines.length >= MAX_LINES_PER_ITEM) return;
    setLines([...lines, emptyLine()]);
    setActive(lines.length);
  }

  function removeLine(index: number) {
    if (lines.length === 1) {
      setLines([emptyLine()]);
      setActive(0);
      return;
    }
    setLines(lines.filter((_, i) => i !== index));
    setActive(Math.max(0, Math.min(active, lines.length - 2)));
  }

  function submit() {
    const result = addToCart(game.id, lines);
    if (result.ok) {
      setMessage({ kind: "ok", text: `${lines.length} ${lines.length === 1 ? "jogo adicionado" : "jogos adicionados"} ao carrinho.` });
      setLines([emptyLine()]);
      setActive(0);
    } else {
      setMessage({ kind: "error", text: result.errors.join(" ") });
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,620px)_320px] lg:justify-between">
      <div className="rounded-lg border border-green/30 bg-green-wash/60 p-5 sm:p-7">
        <div role="tablist" aria-label="Jogos deste volante" className="flex flex-wrap gap-2">
          {lines.map((l, i) => (
            <button
              key={i}
              role="tab"
              type="button"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={[
                "rounded-md border px-3 py-1.5 text-sm font-semibold",
                i === active ? "border-ink bg-ink text-white" : "border-ink/20 bg-white text-ink",
              ].join(" ")}
            >
              Jogo {letter(i)}
              {complete[i] ? " ✓" : ""}
            </button>
          ))}
          {lines.length < MAX_LINES_PER_ITEM && (
            <button type="button" onClick={addLine} className="rounded-md border border-dashed border-ink/40 px-3 py-1.5 text-sm font-semibold text-ink">
              Adicionar jogo
            </button>
          )}
        </div>

        <div className="mt-6 space-y-7">
          <NumberGrid pool={game.main} selected={line.main} tone="main" onToggle={(n) => toggle("main", n)} />
          {game.bonus && (
            <NumberGrid pool={game.bonus} selected={line.bonus} tone="bonus" onToggle={(n) => toggle("bonus", n)} />
          )}
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <button type="button" className="btn-secondary bg-white" onClick={() => updateLine(quickPick(game))}>
            Surpresinha neste jogo
          </button>
          <button type="button" className="btn-secondary bg-white" onClick={() => updateLine(emptyLine())}>
            Limpar jogo {letter(active)}
          </button>
          {lines.length > 1 && (
            <button type="button" className="btn-secondary bg-white" onClick={() => removeLine(active)}>
              Remover jogo {letter(active)}
            </button>
          )}
        </div>
      </div>

      <aside className="h-fit border-t-2 border-ink pt-5">
        <h2 className="wide text-xl font-extrabold">Resumo</h2>
        <dl className="mt-4 space-y-3 text-[0.95rem]">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">Sorteio</dt>
            <dd className="text-right">{slot ? localWeekdayTime(slot.drawAt) : "…"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">Vendas até</dt>
            <dd className="text-right">{slot ? localWeekdayTime(slot.platformCutoffAt) : "…"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">Jogos completos</dt>
            <dd>
              {complete.filter(Boolean).length} de {lines.length}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-rule pt-3 text-lg font-bold">
            <dt>Total</dt>
            <dd>{formatMinor(unit * lines.length, game.currency)}</dd>
          </div>
        </dl>

        {country.allowed ? (
          <button type="button" className="btn-primary mt-6 w-full" disabled={!allComplete} onClick={submit}>
            Adicionar ao carrinho
          </button>
        ) : (
          <p role="status" className="mt-6 rounded-md border border-amber/30 bg-amber-wash px-4 py-3 text-sm text-amber">
            Compras indisponíveis para {country.jurisdiction?.name ?? "este país"}: {country.reason} Troque o
            país simulado no topo da página para continuar a demonstração.
          </p>
        )}
        {!allComplete && country.allowed && (
          <p className="mt-3 text-sm text-ink-soft">Complete todos os jogos para adicionar ao carrinho.</p>
        )}
        {message && (
          <p
            role={message.kind === "error" ? "alert" : "status"}
            className={`mt-4 text-sm ${message.kind === "error" ? "text-red" : "text-green-deep"}`}
          >
            {message.text}{" "}
            {message.kind === "ok" && (
              <Link href="/carrinho" className="font-semibold underline">
                Ir para o carrinho
              </Link>
            )}
          </p>
        )}
      </aside>
    </div>
  );
}
