"use client";

import { useSyncExternalStore } from "react";

/**
 * Relógio compartilhado. No servidor devolve null, para que horários sejam
 * sempre calculados no navegador, no fuso de quem está vendo.
 */
let now: number | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function tick() {
  now = Date.now();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (timer === null) {
    timer = setInterval(tick, 30_000);
    queueMicrotask(tick);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
}

export function useNowMs(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => now,
    () => null,
  );
}
