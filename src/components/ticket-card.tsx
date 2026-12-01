"use client";

import { requireGame } from "@/domain/catalog";
import { formatMinor } from "@/domain/money";
import { TICKET_STATE_LABELS, type TicketState } from "@/domain/ticket-state";
import { letter, lineText, localDateTime } from "@/lib/format";
import { shortId, type DrawRecord, type Ticket } from "@/state/store";

const TONE: Record<TicketState, string> = {
  paid: "border-ink/30 text-ink",
  sent: "border-ink/30 text-ink",
  checking: "border-ink/30 text-ink",
  review: "border-amber/40 bg-amber-wash text-amber",
  confirmed: "border-green bg-green-wash text-green-deep",
  refunded: "border-red/30 bg-red-wash text-red",
  won: "border-green bg-green text-white",
  lost: "border-ink/20 text-ink-soft",
};

const MAIN_PATH: TicketState[] = ["paid", "sent", "checking", "confirmed"];

function Progress({ ticket }: { ticket: Ticket }) {
  const reached = new Set(ticket.history.map((h) => h.state));
  const settled = ticket.state === "won" || ticket.state === "lost";
  const steps = [...MAIN_PATH.map((s) => ({ key: s, label: TICKET_STATE_LABELS[s] })), { key: "drawn", label: "Sorteado" }];
  return (
    <ol className="mt-4 grid grid-cols-5 gap-1 text-[0.72rem] leading-tight sm:text-xs">
      {steps.map((step) => {
        const done = step.key === "drawn" ? settled : reached.has(step.key as TicketState);
        return (
          <li key={step.key} className={`border-t-4 pt-1.5 ${done ? "border-green text-ink" : "border-rule text-ink-soft"}`}>
            {step.label}
          </li>
        );
      })}
    </ol>
  );
}

export function TicketCard({ ticket, draw }: { ticket: Ticket; draw?: DrawRecord }) {
  const game = requireGame(ticket.gameId);
  const prizeTotal = ticket.prizes?.reduce((sum, p) => sum + p.amountMinor, 0) ?? 0;

  return (
    <article className="border-t-2 border-ink py-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="wide text-xl font-extrabold">{game.name}</h3>
          <p className="text-sm text-ink-soft">
            Bilhete {shortId(ticket.id)} | sorteio de {localDateTime(ticket.drawAt)}
          </p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-sm font-semibold ${TONE[ticket.state]}`} aria-live="polite">
          {TICKET_STATE_LABELS[ticket.state]}
        </span>
      </header>

      {ticket.state !== "refunded" && ticket.state !== "review" && <Progress ticket={ticket} />}

      <div className="mt-5 grid gap-6 md:grid-cols-[1fr_300px]">
        <div>
          <ul className="space-y-1 font-mono text-sm">
            {ticket.lines.map((line, i) => {
              const prize = ticket.prizes?.find((p) => p.lineIndex === i);
              return (
                <li key={i}>
                  {letter(i)}&nbsp;&nbsp;{lineText(line)}
                  {prize && (
                    <span className="ml-2 font-sans font-semibold text-green-deep">
                      faixa {prize.tierCode}: {formatMinor(prize.amountMinor)}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>

          {ticket.state === "won" && (
            <p className="mt-4 rounded-md bg-green-wash px-4 py-3 text-green-deep">
              Prêmio de {formatMinor(prizeTotal)} (simulado). Na operação real, o crédito sai quando a LTech
              confirmar o recebimento do prêmio.
            </p>
          )}
          {ticket.state === "refunded" && (
            <p className="mt-4 rounded-md bg-red-wash px-4 py-3 text-red">
              Este bilhete não participa do sorteio. {formatMinor(ticket.officialMinor + ticket.feeMinor)} voltaram
              integralmente para você.
            </p>
          )}
          {ticket.state === "review" && (
            <p className="mt-4 rounded-md bg-amber-wash px-4 py-3 text-amber">
              A imagem recebida não confere com o seu pedido. A equipe está revisando; se não resolver antes do
              corte, o valor volta integralmente.
            </p>
          )}
          {draw && (
            <p className="mt-4 text-sm text-ink-soft">
              Resultado {draw.verified ? "verificado em duas fontes" : "aguardando conferência"}:{" "}
              <span className="font-mono text-ink">{lineText({ main: draw.sourceA.main, bonus: draw.sourceA.bonus, quickPick: false })}</span>
            </p>
          )}

          <details className="mt-4 text-sm">
            <summary className="cursor-pointer font-semibold">Histórico do bilhete</summary>
            <ol className="mt-2 space-y-1 text-ink-soft">
              {ticket.history.map((entry, i) => (
                <li key={i}>
                  <span className="font-mono text-ink">{localDateTime(entry.at)}</span> | {TICKET_STATE_LABELS[entry.state]}: {entry.note}
                </li>
              ))}
            </ol>
          </details>
        </div>

        <div>
          {ticket.evidenceSvg ? (
            <figure>
              {/* Imagem (não HTML injetado): o conteúdo nunca executa código na página. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(ticket.evidenceSvg)}`}
                alt={`Imagem simulada do bilhete ${shortId(ticket.id)}, marcada como simulação`}
                className="w-full rounded-md border border-rule bg-white"
              />
              <figcaption className="mt-2 text-xs text-ink-soft">
                Impressão digital (SHA-256): <span className="break-all font-mono text-ink">{ticket.evidenceHash}</span>
              </figcaption>
            </figure>
          ) : (
            <p className="rounded-md border border-dashed border-rule px-4 py-10 text-center text-sm text-ink-soft">
              {ticket.state === "refunded" ? "Nenhuma imagem: o bilhete não foi comprado." : "A imagem do bilhete aparece aqui assim que a compra for confirmada."}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
