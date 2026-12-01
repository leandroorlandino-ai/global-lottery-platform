import type { Metadata } from "next";
import { Backoffice } from "@/components/backoffice";

export const metadata: Metadata = { title: "Backoffice" };

export default function BackofficePage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
      <h1 className="display text-[clamp(2.2rem,5vw,3.4rem)]">Backoffice</h1>
      <div className="mt-10">
        <Backoffice />
      </div>
    </section>
  );
}
