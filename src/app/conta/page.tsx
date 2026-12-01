import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountArea } from "@/components/account-area";

export const metadata: Metadata = { title: "Minha conta" };

export default function AccountPage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
      <h1 className="display text-[clamp(2.2rem,5vw,3.4rem)]">Minha conta</h1>
      <div className="mt-10">
        <Suspense fallback={<p className="text-ink-soft">Carregando sua conta…</p>}>
          <AccountArea />
        </Suspense>
      </div>
    </section>
  );
}
