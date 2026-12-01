"use client";

import { useMemo, useState } from "react";
import { verifyChain, type ChainCheck } from "@/domain/audit";
import { requireGame } from "@/domain/catalog";
import { JURISDICTIONS } from "@/domain/jurisdictions";
import { ACCOUNT_LABELS, balances, trialBalance, type AccountId } from "@/domain/ledger";
import { formatMinor } from "@/domain/money";
import { SUPPLIER_SCENARIO_LABELS, type SupplierScenario } from "@/domain/supplier/simulator";
import { TICKET_STATE_LABELS, type TicketState } from "@/domain/ticket-state";
import { lineText, localDateTime } from "@/lib/format";
import {
  recheckDraw,
  resetDemo,
  resolveReview,
  RESULT_SCENARIO_LABELS,
  setScenarios,
  shortId,
  useDemoState,
  type ResultScenario,
} from "@/state/store";

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="border-t-2 border-ink pt-6">
      <h2 className="wide text-2xl font-extrabold">{title}</h2>
      {note && <p className="mt-1 max-w-3xl text-ink-soft">{note}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const th = "py-2 pr-4 font-semibold";
const td = "py-2 pr-4 align-top";

export function Backoffice() {
  const state = useDemoState();
  const [chain, setChain] = useState<ChainCheck | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const counts = useMemo(() => {
    const result = {} as Record<TicketState, number>;
    for (const ticket of state.tickets) result[ticket.state] = (result[ticket.state] ?? 0) + 1;
    return result;
  }, [state.tickets]);
  const accountBalances = useMemo(() => balances(state.ledger), [state.ledger]);
  const sum = useMemo(() => trialBalance(state.ledger), [state.ledger]);
  const reviews = state.tickets.filter((t) => t.state === "review");

  if (!state.hydrated) return <p className="text-ink-soft">Carregando…</p>;

  return (
    <div className="space-y-14">
      <p className="rounded-md border border-amber/30 bg-amber-wash px-4 py-3 text-amber">
        Painel interno de demonstração, aberto a quem tem a senha da demo. Na versão real, ele exige login
        da equipe por SSO, MFA e permissões por papel, e fica em endereço separado.
      </p>

      <Section title="Situação dos bilhetes">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {(Object.keys(TICKET_STATE_LABELS) as TicketState[]).map((s) => (
            <div key={s} className="border-l-2 border-rule pl-3">
              <dt className="text-sm text-ink-soft">{TICKET_STATE_LABELS[s]}</dt>
              <dd className="display text-2xl">{counts[s] ?? 0}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section
        title="Revisões pendentes"
        note="Bilhetes cuja imagem não conferiu com o pedido. Nada é confirmado sem uma nova evidência correta."
      >
        {reviews.length === 0 ? (
          <p className="text-ink-soft">Nenhuma revisão pendente.</p>
        ) : (
          <ul className="space-y-4">
            {reviews.map((ticket) => (
              <li key={ticket.id} className="rounded-lg border border-amber/30 bg-amber-wash/50 p-4">
                <p className="font-semibold">
                  Bilhete {shortId(ticket.id)} | {requireGame(ticket.gameId).name}
                </p>
                <p className="mt-1 text-sm">{ticket.evidenceProblems?.join(" ")}</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <button type="button" className="btn-primary px-4 py-2" onClick={() => void resolveReview(ticket.id, true)}>
                    Aprovar com evidência corrigida
                  </button>
                  <button type="button" className="btn-secondary bg-white px-4 py-2" onClick={() => void resolveReview(ticket.id, false)}>
                    Reembolsar o cliente
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Bilhetes">
        {state.tickets.length === 0 ? (
          <p className="text-ink-soft">Nenhum bilhete ainda. Faça uma compra de demonstração.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-rule text-ink-soft">
                  <th className={th}>Bilhete</th>
                  <th className={th}>Loteria</th>
                  <th className={th}>Estado</th>
                  <th className={th}>Jogos</th>
                  <th className={th}>Valor</th>
                  <th className={th}>Ref. fornecedor</th>
                  <th className={th}>Hash da evidência</th>
                </tr>
              </thead>
              <tbody>
                {state.tickets.map((ticket) => (
                  <tr key={ticket.id} className="border-b border-rule">
                    <td className={`${td} font-mono`}>{shortId(ticket.id)}</td>
                    <td className={td}>{requireGame(ticket.gameId).name}</td>
                    <td className={td}>{TICKET_STATE_LABELS[ticket.state]}</td>
                    <td className={`${td} font-mono`}>{ticket.lines.length}</td>
                    <td className={td}>{formatMinor(ticket.officialMinor + ticket.feeMinor)}</td>
                    <td className={`${td} font-mono`}>{ticket.supplierRef ?? "-"}</td>
                    <td className={`${td} font-mono`}>{ticket.evidenceHash ? `${ticket.evidenceHash.slice(0, 12)}…` : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="Sorteios" note="Um resultado só é usado quando duas fontes independentes concordam.">
        {state.draws.length === 0 ? (
          <p className="text-ink-soft">Nenhum sorteio simulado ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-rule text-ink-soft">
                  <th className={th}>Loteria</th>
                  <th className={th}>Fonte A</th>
                  <th className={th}>Fonte B</th>
                  <th className={th}>Situação</th>
                  <th className={th} />
                </tr>
              </thead>
              <tbody>
                {state.draws.map((draw) => (
                  <tr key={draw.id} className="border-b border-rule">
                    <td className={td}>{requireGame(draw.gameId).name}</td>
                    <td className={`${td} font-mono`}>{lineText({ ...draw.sourceA, quickPick: false })}</td>
                    <td className={`${td} font-mono`}>{lineText({ ...draw.sourceB, quickPick: false })}</td>
                    <td className={td}>{draw.verified ? (draw.settled ? "Verificado e apurado" : "Verificado") : "Fontes divergentes"}</td>
                    <td className={td}>
                      {!draw.verified && (
                        <button type="button" className="font-semibold text-green-deep underline" onClick={() => void recheckDraw(draw.id)}>
                          Conferir de novo
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section
        title="Razão contábil"
        note="Partidas dobradas: cada transação soma zero. Valores negativos são créditos (o que a plataforma deve)."
      >
        <table className="w-full max-w-3xl text-left text-sm">
          <tbody>
            {(Object.keys(ACCOUNT_LABELS) as AccountId[]).map((account) => (
              <tr key={account} className="border-b border-rule">
                <td className={td}>{ACCOUNT_LABELS[account]}</td>
                <td className={`${td} text-right font-mono`}>{formatMinor(accountBalances[account])}</td>
              </tr>
            ))}
            <tr className="font-bold">
              <td className={td}>Soma de todos os lançamentos</td>
              <td className={`${td} text-right font-mono ${sum === 0 ? "text-green-deep" : "text-red"}`}>
                {formatMinor(sum)} {sum === 0 ? "(fechado)" : "(ERRO)"}
              </td>
            </tr>
          </tbody>
        </table>
        <p className="mt-3 text-sm text-ink-soft">{state.ledger.length} transações registradas.</p>
      </Section>

      <Section
        title="Trilha de auditoria"
        note="Cada registro guarda o hash do anterior. Se alguém alterar um registro antigo, a verificação aponta onde."
      >
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" className="btn-secondary bg-white" onClick={async () => setChain(await verifyChain(state.audit))}>
            Verificar integridade
          </button>
          {chain && (
            <p role="status" className={chain.ok ? "text-green-deep" : "text-red"}>
              {chain.ok ? `Íntegra: ${chain.count} registros conferidos.` : `Quebrada no registro ${chain.brokenAt}: ${chain.reason}`}
            </p>
          )}
        </div>
        <div className="mt-5 max-h-[480px] overflow-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="sticky top-0 bg-paper">
              <tr className="border-b border-rule text-ink-soft">
                <th className={th}>Nº</th>
                <th className={th}>Quando</th>
                <th className={th}>Quem</th>
                <th className={th}>Ação</th>
                <th className={th}>Detalhe</th>
                <th className={th}>Hash</th>
              </tr>
            </thead>
            <tbody>
              {[...state.audit].reverse().map((entry) => (
                <tr key={entry.seq} className="border-b border-rule">
                  <td className={`${td} font-mono`}>{entry.seq}</td>
                  <td className={td}>{localDateTime(entry.at)}</td>
                  <td className={td}>{entry.actor}</td>
                  <td className={`${td} font-mono`}>{entry.action}</td>
                  <td className={td}>
                    {entry.entity}
                    {entry.detail ? `: ${entry.detail}` : ""}
                  </td>
                  <td className={`${td} font-mono`}>{entry.hash.slice(0, 10)}…</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Jurisdições" note="Todo país começa bloqueado. Liberar exige parecer jurídico registrado.">
        <table className="w-full max-w-4xl text-left text-sm">
          <thead>
            <tr className="border-b border-rule text-ink-soft">
              <th className={th}>País</th>
              <th className={th}>Situação</th>
              <th className={th}>Motivo</th>
              <th className={th}>Parecer</th>
            </tr>
          </thead>
          <tbody>
            {JURISDICTIONS.map((j) => (
              <tr key={j.code} className="border-b border-rule">
                <td className={td}>{j.name}</td>
                <td className={`${td} font-semibold ${j.status === "allowed" ? "text-green-deep" : "text-red"}`}>
                  {j.status === "allowed" ? "Liberado" : "Bloqueado"}
                </td>
                <td className={td}>{j.reason}</td>
                <td className={`${td} font-mono`}>{j.legalOpinionRef ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Simulador" note="Escolha o que acontece nas próximas compras e sorteios para testar cada exceção.">
        <div className="grid gap-8 md:grid-cols-2">
          <fieldset>
            <legend className="font-semibold">Fornecedor de bilhetes</legend>
            <div className="mt-3 space-y-2">
              {(Object.keys(SUPPLIER_SCENARIO_LABELS) as SupplierScenario[]).map((key) => (
                <label key={key} className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="supplier"
                    className="mt-1 accent-green"
                    checked={state.supplierScenario === key}
                    onChange={() => void setScenarios({ supplierScenario: key })}
                  />
                  <span>{SUPPLIER_SCENARIO_LABELS[key]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="font-semibold">Resultado do sorteio</legend>
            <div className="mt-3 space-y-2">
              {(Object.keys(RESULT_SCENARIO_LABELS) as ResultScenario[]).map((key) => (
                <label key={key} className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="result"
                    className="mt-1 accent-green"
                    checked={state.resultScenario === key}
                    onChange={() => void setScenarios({ resultScenario: key })}
                  />
                  <span>{RESULT_SCENARIO_LABELS[key]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          {confirmReset ? (
            <>
              <span>Apagar todos os dados desta demonstração neste navegador?</span>
              <button
                type="button"
                className="btn-primary bg-red px-4 py-2 hover:bg-red"
                onClick={() => {
                  void resetDemo();
                  setConfirmReset(false);
                  setChain(null);
                }}
              >
                Sim, apagar
              </button>
              <button type="button" className="btn-secondary bg-white px-4 py-2" onClick={() => setConfirmReset(false)}>
                Cancelar
              </button>
            </>
          ) : (
            <button type="button" className="btn-secondary bg-white" onClick={() => setConfirmReset(true)}>
              Reiniciar demonstração
            </button>
          )}
        </div>
      </Section>
    </div>
  );
}
