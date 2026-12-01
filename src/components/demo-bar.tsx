"use client";

import { JURISDICTIONS } from "@/domain/jurisdictions";
import { updateProfile, useDemoState } from "@/state/store";

export function DemoBar() {
  const state = useDemoState();
  return (
    <div className="border-b border-amber/25 bg-amber-wash text-amber">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-2 text-sm sm:px-8">
        <p className="font-semibold">
          Ambiente de demonstração: nenhuma venda, pagamento ou bilhete é real.
        </p>
        <label className="flex items-center gap-2">
          <span>País simulado</span>
          <select
            className="rounded border border-amber/40 bg-white px-2 py-1 text-ink"
            value={state.profile.countryCode}
            disabled={!state.hydrated}
            onChange={(event) => void updateProfile({ countryCode: event.target.value })}
          >
            {JURISDICTIONS.map((j) => (
              <option key={j.code} value={j.code}>
                {j.name}
                {j.status === "blocked" ? " (bloqueado)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
