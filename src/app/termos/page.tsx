import type { Metadata } from "next";

export const metadata: Metadata = { title: "Termos de uso (minuta)" };

export default function TermsPage() {
  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">
      <h1 className="display text-[clamp(2.2rem,5vw,3.4rem)]">Termos de uso</h1>
      <p className="mt-6 rounded-md border border-amber/30 bg-amber-wash px-4 py-3 text-amber">
        Minuta de trabalho, sem validade. O texto definitivo será escrito e aprovado pelo jurídico para cada
        país liberado.
      </p>
      <div className="mt-8 space-y-5 leading-relaxed text-ink-soft">
        <p>
          A plataforma presta um serviço de intermediação: compra, por meio de parceiro, bilhetes oficiais
          de loterias estrangeiras escolhidos pelo cliente. A plataforma não organiza sorteios e não paga
          prêmios com recursos próprios.
        </p>
        <p>
          Um bilhete só é considerado comprado quando a confirmação do parceiro, a imagem do bilhete e os
          números conferem com o pedido antes do horário de corte. Se isso não acontecer, o valor pago é
          reembolsado integralmente e o pedido não participa do sorteio.
        </p>
        <p>
          O preço de cada jogo mostra o preço oficial do bilhete e a taxa de serviço separadamente.
        </p>
        <p>
          O serviço é proibido para menores de 18 anos e só está disponível nos países liberados por parecer
          jurídico.
        </p>
      </div>
    </section>
  );
}
