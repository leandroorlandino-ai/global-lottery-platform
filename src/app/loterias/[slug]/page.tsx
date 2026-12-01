import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Playslip } from "@/components/playslip";
import { GAMES, getGame } from "@/domain/catalog";
import { matrixLabel } from "@/domain/games";
import { formatMinor } from "@/domain/money";

export function generateStaticParams() {
  return GAMES.map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({ params }: PageProps<"/loterias/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: getGame(slug)?.name ?? "Loteria" };
}

export default async function LotteryPage({ params }: PageProps<"/loterias/[slug]">) {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) notFound();

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
      <p className="text-ink-soft">{game.origin}</p>
      <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.6rem)]">{game.name}</h1>
      <p className="mt-3 text-lg text-ink-soft">
        Escolha {matrixLabel(game)}. Cada jogo custa{" "}
        {formatMinor(game.officialPriceMinor)} de preço oficial mais {formatMinor(game.serviceFeeMinor)} de
        taxa de serviço.
      </p>

      <div className="mt-10">
        <Playslip gameId={game.id} />
      </div>

      <div className="mt-16 max-w-2xl">
        <h2 className="wide text-2xl font-extrabold">Faixas de prêmio (fictícias)</h2>
        <table className="mt-4 w-full border-t-2 border-ink text-left">
          <thead>
            <tr className="border-b border-rule text-sm text-ink-soft">
              <th className="py-2 font-semibold">Acertos</th>
              <th className="py-2 text-right font-semibold">Prêmio por jogo</th>
            </tr>
          </thead>
          <tbody>
            {game.prizeTiers.map((tier) => (
              <tr key={tier.code} className="border-b border-rule">
                <td className="py-2">
                  {tier.main} {tier.main === 1 ? "número" : "números"}
                  {game.bonus ? ` + ${tier.bonus} ${game.bonus.label.toLowerCase()}` : ""}
                </td>
                <td className="py-2 text-right font-semibold">
                  {tier.kind === "jackpot" ? "Jackpot" : formatMinor(tier.amountMinor ?? 0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
