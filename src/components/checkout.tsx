"use client";

import { DateTime } from "luxon";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { requireGame } from "@/domain/catalog";
import { allGatesPass } from "@/domain/compliance";
import { formatMinor } from "@/domain/money";
import { letter, lineText, localDateTime } from "@/lib/format";
import { useNowMs } from "@/state/clock";
import { checkout, previewCheckout, removeFromCart, useDemoState } from "@/state/store";

function GateMark({ passed }: { passed: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${passed ? "bg-green" : "bg-red"}`}
    >
      {passed ? "✓" : "✕"}
    </span>
  );
}

export function Checkout() {
  const state = useDemoState();
  const nowMs = useNowMs();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = useMemo(
    () => (nowMs === null || !state.hydrated ? null : previewCheckout(state, DateTime.fromMillis(nowMs))),
    [state, nowMs],
  );

  if (!state.hydrated || preview === null) {
    return <p className="text-ink-soft">Carregando o carrinho…</p>;
  }

  if (state.cart.length === 0) {
    return (
      <div className="max-w-xl">
        <p className="text-lg">Seu carrinho está vazio.</p>
        <Link href="/loterias" className="btn-primary mt-6">
          Escolher uma loteria
        </Link>
      </div>
    );
  }

  const official = preview.items.reduce((sum, item) => sum + item.officialMinor, 0);
  const fees = preview.items.reduce((sum, item) => sum + item.feeMinor, 0);
  const canPay = allGatesPass(preview.gates);

  async function pay() {
    setBusy(true);
    setError(null);
    const result = await checkout();
    setBusy(false);
    if (result.ok) router.push(`/conta?pedido=${result.orderId}`);
    else setError(result.reason);
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_360px]">
      <div>
        <ul className="border-t-2 border-ink">
          {state.cart.map((item, index) => {
            const game = requireGame(item.gameId);
            const previewItem = preview.items[index];
            return (
              <li key={item.id} className="border-b border-rule py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <p className="wide text-lg font-extrabold">{game.name}</p>
                    <p className="text-sm text-ink-soft">
                      Sorteio de {localDateTime(previewItem.drawAt)} | vendas até {localDateTime(previewItem.platformCutoffAt)}
                    </p>
                  </div>
                  <button type="button" onClick={() => removeFromCart(item.id)} className="text-sm font-semibold text-red underline">
                    Remover
                  </button>
                </div>
                <ul className="mt-3 space-y-1 font-mono text-sm">
                  {item.lines.map((line, i) => (
                    <li key={i}>
                      {letter(i)}&nbsp;&nbsp;{lineText(line)}
                      {line.quickPick ? <span className="ml-2 font-sans text-ink-soft">(surpresinha)</span> : null}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-sm text-ink-soft">
                  {item.lines.length} × {formatMinor(game.officialPriceMinor + game.serviceFeeMinor)} ={" "}
                  {formatMinor(previewItem.officialMinor + previewItem.feeMinor)}
                </p>
              </li>
            );
          })}
        </ul>

        <h2 className="wide mt-12 text-xl font-extrabold">Antes de pagar, a plataforma confere</h2>
        <ul className="mt-4 space-y-3">
          {preview.gates.map((gate) => (
            <li key={gate.id} className="flex gap-3">
              <GateMark passed={gate.passed} />
              <div>
                <p className="font-semibold">{gate.label}</p>
                <p className="text-sm text-ink-soft">{gate.detail}</p>
              </div>
            </li>
          ))}
        </ul>
        {!canPay && (
          <p className="mt-4 text-sm text-ink-soft">
            Ajuste o perfil de demonstração em <Link href="/conta#perfil" className="font-semibold underline">Minha conta</Link> ou o país simulado no topo da página.
          </p>
        )}
      </div>

      <aside className="h-fit border-t-2 border-ink pt-5">
        <h2 className="wide text-xl font-extrabold">Pagamento</h2>
        <dl className="mt-4 space-y-3">
          <div className="flex justify-between">
            <dt className="text-ink-soft">Preço oficial dos bilhetes</dt>
            <dd>{formatMinor(official)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-soft">Taxa de serviço</dt>
            <dd>{formatMinor(fees)}</dd>
          </div>
          <div className="flex justify-between border-t border-rule pt-3 text-lg font-bold">
            <dt>Total</dt>
            <dd>{formatMinor(preview.totalMinor)}</dd>
          </div>
        </dl>
        <button type="button" className="btn-primary mt-6 w-full" disabled={!canPay || busy} onClick={pay}>
          {busy ? "Processando…" : `Pagar ${formatMinor(preview.totalMinor)} (simulação)`}
        </button>
        <p className="mt-3 text-sm text-ink-soft">
          Nenhuma cobrança é feita. Na versão real, o cartão é digitado na página do provedor de
          pagamento, fora dos nossos servidores.
        </p>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red">
            {error}
          </p>
        )}
      </aside>
    </div>
  );
}
