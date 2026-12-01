"use client";

import Link from "next/link";
import { useDemoState } from "@/state/store";

export function CartLink() {
  const state = useDemoState();
  const lines = state.cart.reduce((sum, item) => sum + item.lines.length, 0);
  return (
    <Link
      href="/carrinho"
      className="rounded-md border border-ink/15 px-3 py-1.5 font-semibold text-ink hover:border-ink"
    >
      Carrinho{lines > 0 ? ` (${lines} ${lines === 1 ? "jogo" : "jogos"})` : ""}
    </Link>
  );
}
