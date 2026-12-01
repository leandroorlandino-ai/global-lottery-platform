import type { Metadata } from "next";
import { UpcomingDraws } from "@/components/upcoming-draws";

export const metadata: Metadata = { title: "Loterias" };

export default function LotteriesPage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
      <h1 className="display text-[clamp(2.2rem,5vw,3.4rem)]">Loterias</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">
        O catálogo real virá da LTech e só entra depois da aprovação jurídica de cada loteria. Por
        enquanto, três loterias fictícias mostram como o catálogo funciona.
      </p>
      <div className="mt-10">
        <UpcomingDraws />
      </div>
    </section>
  );
}
