import type { Metadata } from "next";

export const metadata: Metadata = { title: "Jogo responsável" };

const TOOLS = [
  {
    title: "Limites de gasto",
    text: "Defina quanto pode gastar por dia, semana ou mês. Reduzir vale na hora; aumentar só vale depois de um prazo de espera.",
  },
  {
    title: "Pausa e autoexclusão",
    text: "Pause a conta por um período ou se exclua. Durante a pausa, compras e ofertas ficam bloqueadas.",
  },
  {
    title: "Histórico de gastos",
    text: "Veja quanto gastou e quanto recebeu, a qualquer momento, na sua conta.",
  },
  {
    title: "Verificação de idade",
    text: "Toda conta passa por verificação de identidade e idade antes do primeiro pagamento.",
  },
];

export default function ResponsibleGamingPage() {
  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">
      <h1 className="display text-[clamp(2.2rem,5vw,3.4rem)]">Jogo responsável</h1>
      <p className="mt-6 text-lg leading-relaxed text-ink-soft">
        Loteria é entretenimento, não fonte de renda. As ferramentas abaixo fazem parte da plataforma desde
        a primeira versão. Nesta demonstração, os limites e a autoexclusão podem ser testados em Minha conta.
      </p>
      <div className="mt-10 space-y-8">
        {TOOLS.map((tool) => (
          <div key={tool.title} className="border-l-4 border-green pl-5">
            <h2 className="text-xl font-bold">{tool.title}</h2>
            <p className="mt-2 leading-relaxed text-ink-soft">{tool.text}</p>
          </div>
        ))}
      </div>
      <p className="mt-12 text-ink-soft">
        Os canais de ajuda de cada país atendido serão listados aqui quando os países forem liberados.
      </p>
    </section>
  );
}
