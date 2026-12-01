"use client";

import { useEffect } from "react";
import { hydrate } from "@/state/store";

/** Carrega a demonstração salva neste navegador depois que a página abre. */
export function StoreHydrator() {
  useEffect(() => {
    hydrate();
  }, []);
  return null;
}
