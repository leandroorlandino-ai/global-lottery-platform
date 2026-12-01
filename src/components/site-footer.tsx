import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-rule bg-surface">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-10 text-sm text-ink-soft sm:px-8 md:grid-cols-[2fr_1fr]">
        <div className="space-y-2">
          <p>
            Global Lottery é um nome provisório. Esta é uma demonstração em desenvolvimento, sem valor
            comercial: as loterias, os valores e os bilhetes exibidos são fictícios.
          </p>
          <p>Proibido para menores de 18 anos. Jogue com responsabilidade.</p>
        </div>
        <nav aria-label="Rodapé" className="flex flex-col gap-2">
          <Link href="/jogo-responsavel" className="hover:text-ink">
            Jogo responsável
          </Link>
          <Link href="/termos" className="hover:text-ink">
            Termos de uso (minuta)
          </Link>
          <Link href="/bloqueado" className="hover:text-ink">
            Países atendidos
          </Link>
        </nav>
      </div>
    </footer>
  );
}
