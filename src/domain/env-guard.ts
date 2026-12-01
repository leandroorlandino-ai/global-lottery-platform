/**
 * Trava de ambiente (seção 2 do documento): esta versão é somente demonstração.
 * O build falha se encontrar chave real de pagamento ou se alguém tentar
 * marcar o ambiente como produção antes do Portão 4.
 */
const LIVE_SECRET_PATTERNS: readonly RegExp[] = [
  /\bsk_live_[A-Za-z0-9]{8,}/,
  /\brk_live_[A-Za-z0-9]{8,}/,
  /\bpk_live_[A-Za-z0-9]{8,}/,
];

export function findLiveSecrets(env: Record<string, string | undefined>): string[] {
  return Object.entries(env)
    .filter(([, value]) => typeof value === "string" && LIVE_SECRET_PATTERNS.some((p) => p.test(value)))
    .map(([name]) => name);
}

export function assertSafeEnvironment(env: Record<string, string | undefined>): void {
  if (env.APP_ENV === "production") {
    throw new Error(
      "Operação real não autorizada: esta versão é somente demonstração (Portão 4 fechado).",
    );
  }
  const live = findLiveSecrets(env);
  if (live.length > 0) {
    throw new Error(
      `Chave real de pagamento encontrada fora da produção: ${live.join(", ")}. Remova antes de continuar.`,
    );
  }
}
