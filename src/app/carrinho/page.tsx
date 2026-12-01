import type { Metadata } from "next";
import { Checkout } from "@/components/checkout";

export const metadata: Metadata = { title: "Carrinho" };

export default function CartPage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
      <h1 className="display text-[clamp(2.2rem,5vw,3.4rem)]">Carrinho</h1>
      <div className="mt-10">
        <Checkout />
      </div>
    </section>
  );
}
