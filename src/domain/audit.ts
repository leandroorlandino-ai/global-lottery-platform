/**
 * Trilha de auditoria encadeada por hash (regra 7 do documento).
 * Cada registro guarda o hash do anterior: alterar um registro antigo
 * quebra a corrente e a verificação aponta onde.
 */
export type AuditActor = "cliente" | "sistema" | "fornecedor (simulado)" | "equipe";

export interface AuditEntry {
  seq: number;
  at: string;
  actor: AuditActor;
  action: string;
  entity: string;
  detail: string;
  prevHash: string;
  hash: string;
}

export const GENESIS_HASH = "0".repeat(64);

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function payload(entry: Omit<AuditEntry, "hash">): string {
  return JSON.stringify([
    entry.seq,
    entry.at,
    entry.actor,
    entry.action,
    entry.entity,
    entry.detail,
    entry.prevHash,
  ]);
}

export async function appendAudit(
  log: readonly AuditEntry[],
  input: { at: string; actor: AuditActor; action: string; entity: string; detail: string },
): Promise<AuditEntry[]> {
  const previous = log.at(-1);
  const base = {
    seq: (previous?.seq ?? 0) + 1,
    prevHash: previous?.hash ?? GENESIS_HASH,
    ...input,
  };
  const hash = await sha256Hex(payload(base));
  return [...log, { ...base, hash }];
}

export type ChainCheck = { ok: true; count: number } | { ok: false; brokenAt: number; reason: string };

export async function verifyChain(log: readonly AuditEntry[]): Promise<ChainCheck> {
  let expectedPrev = GENESIS_HASH;
  for (const entry of log) {
    if (entry.prevHash !== expectedPrev) {
      return { ok: false, brokenAt: entry.seq, reason: "Hash anterior não confere." };
    }
    const { hash, ...rest } = entry;
    if ((await sha256Hex(payload(rest))) !== hash) {
      return { ok: false, brokenAt: entry.seq, reason: "Conteúdo alterado depois do registro." };
    }
    expectedPrev = hash;
  }
  return { ok: true, count: log.length };
}
