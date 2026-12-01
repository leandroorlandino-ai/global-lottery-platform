import { DateTime } from "luxon";
import { checkJurisdiction } from "./jurisdictions";
import { formatMinor } from "./money";
import { formatLocal } from "./schedule";

export type KycStatus = "approved" | "pending" | "rejected";

export type GateId = "jurisdiction" | "age" | "kyc" | "self_exclusion" | "limit" | "cutoff";

export interface Gate {
  id: GateId;
  label: string;
  passed: boolean;
  detail: string;
}

export interface CheckoutContext {
  countryCode: string;
  birthDate: string;
  kycStatus: KycStatus;
  selfExcluded: boolean;
  spentTodayMinor: number;
  dailyLimitMinor: number;
  orderTotalMinor: number;
  now: DateTime;
  cutoffs: { gameName: string; platformCutoffAt: DateTime }[];
}

export function ageOn(birthDate: string, now: DateTime): number | null {
  const birth = DateTime.fromISO(birthDate, { zone: now.zone });
  if (!birth.isValid) return null;
  return Math.floor(now.diff(birth, "years").years);
}

export function checkoutGates(ctx: CheckoutContext): Gate[] {
  const jurisdiction = checkJurisdiction(ctx.countryCode);
  const minAge = jurisdiction.jurisdiction?.minAge ?? 18;
  const age = ageOn(ctx.birthDate, ctx.now);
  const remaining = ctx.dailyLimitMinor - ctx.spentTodayMinor;
  const lateGames = ctx.cutoffs.filter((c) => ctx.now.toMillis() >= c.platformCutoffAt.toMillis());

  return [
    {
      id: "jurisdiction",
      label: "País liberado",
      passed: jurisdiction.allowed,
      detail: jurisdiction.allowed
        ? `${jurisdiction.jurisdiction?.name}: ${jurisdiction.reason}`
        : `${jurisdiction.jurisdiction?.name ?? ctx.countryCode}: ${jurisdiction.reason}`,
    },
    {
      id: "age",
      label: `Idade mínima (${minAge} anos)`,
      passed: age !== null && age >= minAge,
      detail: age === null ? "Data de nascimento inválida." : `Idade informada: ${age} anos.`,
    },
    {
      id: "kyc",
      label: "Identidade verificada (KYC)",
      passed: ctx.kycStatus === "approved",
      detail:
        ctx.kycStatus === "approved"
          ? "Verificação aprovada (simulada)."
          : ctx.kycStatus === "pending"
            ? "Verificação pendente: o pagamento só é liberado depois da aprovação."
            : "Verificação reprovada: compra bloqueada.",
    },
    {
      id: "self_exclusion",
      label: "Sem autoexclusão ativa",
      passed: !ctx.selfExcluded,
      detail: ctx.selfExcluded ? "Autoexclusão ativa: compras bloqueadas." : "Nenhuma pausa ativa.",
    },
    {
      id: "limit",
      label: "Dentro do limite diário",
      passed: ctx.orderTotalMinor <= remaining,
      detail: `Limite disponível hoje: ${formatMinor(Math.max(remaining, 0))}. Pedido: ${formatMinor(ctx.orderTotalMinor)}.`,
    },
    {
      id: "cutoff",
      label: "Antes do horário de corte",
      passed: ctx.cutoffs.length > 0 && lateGames.length === 0,
      detail:
        ctx.cutoffs.length === 0
          ? "Carrinho vazio."
          : lateGames.length > 0
            ? `Vendas encerradas para: ${lateGames.map((g) => g.gameName).join(", ")}.`
            : ctx.cutoffs
                .map((c) => `${c.gameName}: vendas até ${formatLocal(c.platformCutoffAt)}`)
                .join(" | "),
    },
  ];
}

export function allGatesPass(gates: Gate[]): boolean {
  return gates.every((gate) => gate.passed);
}
