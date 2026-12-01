import type { Metadata } from "next";
import { JURISDICTIONS } from "@/domain/jurisdictions";

export const metadata: Metadata = { title: "Países atendidos" };

export default function BlockedPage() {
  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">
      <h1 className="display text-[clamp(2.2rem,5vw,3.4rem)]">Países atendidos</h1>
      <p className="mt-6 text-lg leading-relaxed text-ink-soft">
        A plataforma só atende onde a intermediação de bilhetes de loteria foi aprovada por parecer
        jurídico. Todo país começa bloqueado. Hoje, nenhum país real está liberado: o único país liberado é
        fictício e existe só para esta demonstração.
      </p>
      <p className="mt-4 text-lg leading-relaxed text-ink-soft">
        O Brasil permanece bloqueado até aprovação jurídica expressa. O bloqueio vale para cadastro,
        compras, meios de pagamento locais, publicidade e afiliados.
      </p>
      <ul className="mt-10 border-t-2 border-ink">
        {JURISDICTIONS.map((j) => (
          <li key={j.code} className="flex flex-wrap justify-between gap-3 border-b border-rule py-3">
            <span className="font-semibold">{j.name}</span>
            <span className={j.status === "allowed" ? "text-green-deep" : "text-red"}>
              {j.status === "allowed" ? "Liberado (demonstração)" : `Bloqueado: ${j.reason}`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
