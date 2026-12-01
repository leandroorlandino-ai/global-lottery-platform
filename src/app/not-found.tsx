import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-20 sm:px-8">
      <h1 className="display text-[clamp(2.2rem,5vw,3.4rem)]">Página não encontrada</h1>
      <p className="mt-4 text-lg text-ink-soft">O endereço não existe nesta demonstração.</p>
      <Link href="/" className="btn-primary mt-8">
        Voltar ao início
      </Link>
    </section>
  );
}
