import Link from "next/link";
import { HeroTicket } from "@/components/hero-ticket";
import { UpcomingDraws } from "@/components/upcoming-draws";

const STEPS = [
  {
    title: "Escolha a loteria e os números",
    text: "Marque no volante ou peça uma surpresinha. O sistema confere cada jogo pelas regras da loteria.",
  },
  {
    title: "Pague, e o valor fica reservado",
    text: "O dinheiro só vira compra quando o bilhete é confirmado. Até lá, ele fica separado.",
  },
  {
    title: "Receba a imagem do bilhete",
    text: "Um parceiro compra o bilhete oficial no país da loteria. A imagem chega à sua conta antes do sorteio.",
  },
  {
    title: "Acompanhe o resultado",
    text: "O resultado é conferido em duas fontes. Se o bilhete for premiado, cuidamos do resgate.",
  },
];

const COMMITMENTS = [
  {
    title: "Nenhum bilhete sem prova",
    text: "Um bilhete só conta como comprado quando a confirmação, a imagem e os números conferem com o seu pedido.",
  },
  {
    title: "Nenhum valor perdido no caminho",
    text: "Se a compra não for confirmada antes do horário de corte, o reembolso é automático e integral.",
  },
  {
    title: "Nenhum país sem parecer jurídico",
    text: "Só atendemos onde a intermediação foi aprovada por advogados. Hoje, nenhum país real está liberado.",
  },
];

export default function Home() {
  return (
    <>
      <section className="border-b border-rule">
        <div className="mx-auto grid w-full max-w-6xl gap-14 px-5 py-14 sm:px-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:py-24">
          <div>
            <h1 className="display text-[clamp(2.5rem,6vw,4.5rem)]">
              Você escolhe os números. Nós compramos o bilhete oficial.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
              Antes do sorteio, a imagem do seu bilhete aparece na sua conta. Se a compra não for
              confirmada a tempo, o valor volta inteiro para você.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/loterias" className="btn-primary">
                Escolher uma loteria
              </Link>
              <Link href="#como-funciona" className="btn-secondary">
                Ver como funciona
              </Link>
            </div>
          </div>
          <HeroTicket />
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8">
        <h2 className="wide text-3xl font-extrabold">Próximos sorteios</h2>
        <p className="mt-2 max-w-2xl text-ink-soft">
          As três loterias abaixo são fictícias e existem só para a demonstração.
        </p>
        <div className="mt-8">
          <UpcomingDraws />
        </div>
      </section>

      <section id="como-funciona" className="border-y border-rule bg-surface">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8">
          <h2 className="wide text-3xl font-extrabold">Como funciona</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-t-2 border-green pt-4">
                <span className="display block text-4xl text-green">{index + 1}</span>
                <h3 className="mt-3 text-lg font-bold">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8">
        <h2 className="wide text-3xl font-extrabold">Três regras que não mudam</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-3">
          {COMMITMENTS.map((item) => (
            <div key={item.title} className="border-l-4 border-ink pl-5">
              <h3 className="text-lg font-bold">{item.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{item.text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
