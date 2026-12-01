"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { GAMES, requireGame } from "@/domain/catalog";
import { JURISDICTIONS } from "@/domain/jurisdictions";
import { formatMinor } from "@/domain/money";
import { isFinal } from "@/domain/ticket-state";
import { localDateTime } from "@/lib/format";
import { runDraw, shortId, spentToday, updateProfile, useDemoState, type Profile } from "@/state/store";
import { TicketCard } from "./ticket-card";

const ORDER_STATUS: Record<string, string> = {
  paid: "Comprando os bilhetes",
  completed: "Bilhetes comprados",
  partially_refunded: "Parcialmente reembolsado",
  refunded: "Reembolsado",
};

function ProfileForm({ profile }: { profile: Profile }) {
  const [draft, setDraft] = useState(profile);
  const [saved, setSaved] = useState(false);
  const field = "mt-1 w-full rounded-md border border-ink/20 bg-white px-3 py-2";

  return (
    <form
      className="grid max-w-2xl gap-5 sm:grid-cols-2"
      onSubmit={async (event) => {
        event.preventDefault();
        await updateProfile(draft);
        setSaved(true);
      }}
    >
      <label className="sm:col-span-2">
        <span className="font-semibold">Nome</span>
        <input className={field} value={draft.name} onChange={(e) => { setDraft({ ...draft, name: e.target.value }); setSaved(false); }} />
      </label>
      <label>
        <span className="font-semibold">Data de nascimento</span>
        <input type="date" className={field} value={draft.birthDate} onChange={(e) => { setDraft({ ...draft, birthDate: e.target.value }); setSaved(false); }} />
      </label>
      <label>
        <span className="font-semibold">País de residência</span>
        <select className={field} value={draft.countryCode} onChange={(e) => { setDraft({ ...draft, countryCode: e.target.value }); setSaved(false); }}>
          {JURISDICTIONS.map((j) => (
            <option key={j.code} value={j.code}>
              {j.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="font-semibold">Verificação de identidade (simulada)</span>
        <select className={field} value={draft.kycStatus} onChange={(e) => { setDraft({ ...draft, kycStatus: e.target.value as Profile["kycStatus"] }); setSaved(false); }}>
          <option value="approved">Aprovada</option>
          <option value="pending">Pendente</option>
          <option value="rejected">Reprovada</option>
        </select>
      </label>
      <label>
        <span className="font-semibold">Limite diário de gastos (US$)</span>
        <input
          type="number"
          min={0}
          step={1}
          className={field}
          value={draft.dailyLimitMinor / 100}
          onChange={(e) => { setDraft({ ...draft, dailyLimitMinor: Math.max(0, Math.round(Number(e.target.value) || 0)) * 100 }); setSaved(false); }}
        />
      </label>
      <label className="flex items-center gap-3 sm:col-span-2">
        <input type="checkbox" className="h-5 w-5 accent-green" checked={draft.selfExcluded} onChange={(e) => { setDraft({ ...draft, selfExcluded: e.target.checked }); setSaved(false); }} />
        <span>Pausa por autoexclusão ativa</span>
      </label>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button type="submit" className="btn-primary">
          Salvar perfil
        </button>
        {saved && <span role="status" className="text-green-deep">Perfil salvo.</span>}
      </div>
    </form>
  );
}

export function AccountArea() {
  const state = useDemoState();
  const params = useSearchParams();
  const highlightedOrder = params.get("pedido");
  const [drawMessage, setDrawMessage] = useState<string | null>(null);

  const openGames = useMemo(
    () => GAMES.filter((g) => state.tickets.some((t) => t.gameId === g.id && !isFinal(t.state))),
    [state.tickets],
  );

  if (!state.hydrated) return <p className="text-ink-soft">Carregando sua conta…</p>;

  const prizeTotal = state.tickets.reduce((sum, t) => sum + (t.prizes?.reduce((s, p) => s + p.amountMinor, 0) ?? 0), 0);

  return (
    <div className="space-y-16">
      {highlightedOrder && (
        <p role="status" className="rounded-md bg-green-wash px-4 py-3 text-green-deep">
          Pedido {shortId(highlightedOrder)} pago (simulação). Os bilhetes foram enviados ao fornecedor
          simulado; acompanhe a confirmação abaixo.
        </p>
      )}

      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="wide text-2xl font-extrabold">Seus bilhetes</h2>
          <p className="text-ink-soft">
            Gasto hoje: {formatMinor(spentToday(state))} de {formatMinor(state.profile.dailyLimitMinor)} | prêmios simulados:{" "}
            {formatMinor(prizeTotal)}
          </p>
        </div>

        {openGames.length > 0 && (
          <div className="mt-6 rounded-lg border border-rule bg-surface p-5">
            <p className="font-semibold">Sorteio de demonstração</p>
            <p className="mt-1 text-sm text-ink-soft">
              Simula a chegada do horário de corte e do sorteio. Bilhetes ainda não confirmados são reembolsados;
              os confirmados são apurados com resultado de duas fontes.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {openGames.map((game) => (
                <button
                  key={game.id}
                  type="button"
                  className="btn-secondary bg-white"
                  onClick={async () => setDrawMessage((await runDraw(game.id)).message)}
                >
                  Simular sorteio da {game.name}
                </button>
              ))}
            </div>
            {drawMessage && (
              <p role="status" className="mt-3 text-sm">
                {drawMessage}
              </p>
            )}
          </div>
        )}

        {state.tickets.length === 0 ? (
          <div className="mt-8">
            <p>Você ainda não tem bilhetes.</p>
            <Link href="/loterias" className="btn-primary mt-4">
              Escolher uma loteria
            </Link>
          </div>
        ) : (
          <div className="mt-8">
            {state.tickets.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} draw={state.draws.find((d) => d.id === ticket.drawId)} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="wide text-2xl font-extrabold">Pedidos</h2>
        {state.orders.length === 0 ? (
          <p className="mt-4 text-ink-soft">Nenhum pedido ainda.</p>
        ) : (
          <table className="mt-4 w-full border-t-2 border-ink text-left text-sm">
            <thead>
              <tr className="border-b border-rule text-ink-soft">
                <th className="py-2 font-semibold">Pedido</th>
                <th className="py-2 font-semibold">Data</th>
                <th className="py-2 font-semibold">Loterias</th>
                <th className="py-2 font-semibold">Situação</th>
                <th className="py-2 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {state.orders.map((order) => (
                <tr key={order.id} className="border-b border-rule">
                  <td className="py-2 font-mono">{shortId(order.id)}</td>
                  <td className="py-2">{localDateTime(order.createdAt)}</td>
                  <td className="py-2">{order.items.map((i) => requireGame(i.gameId).name).join(", ")}</td>
                  <td className="py-2">{ORDER_STATUS[order.status]}</td>
                  <td className="py-2 text-right">{formatMinor(order.totalMinor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section id="perfil">
        <h2 className="wide text-2xl font-extrabold">Perfil de demonstração</h2>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Mude os dados para ver os portões do checkout funcionando: menor de idade, verificação pendente,
          autoexclusão ou limite estourado bloqueiam a compra.
        </p>
        <div className="mt-6">
          <ProfileForm key={JSON.stringify(state.profile)} profile={state.profile} />
        </div>
      </section>
    </div>
  );
}
