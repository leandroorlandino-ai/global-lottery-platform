/**
 * Motor de jurisdições, "nega por padrão" (regra 1 do documento).
 * Um país só é liberado com parecer jurídico registrado. Nesta demonstração,
 * o único país liberado é fictício.
 */
export type JurisdictionStatus = "allowed" | "blocked";

export interface Jurisdiction {
  code: string;
  name: string;
  status: JurisdictionStatus;
  minAge: number;
  reason: string;
  legalOpinionRef?: string;
}

export const JURISDICTIONS: readonly Jurisdiction[] = [
  {
    code: "XD",
    name: "Demolândia (país fictício)",
    status: "allowed",
    minAge: 18,
    reason: "Liberado só para a demonstração.",
    legalOpinionRef: "DEMO-000",
  },
  {
    code: "BR",
    name: "Brasil",
    status: "blocked",
    minAge: 18,
    reason: "Bloqueado até aprovação jurídica expressa.",
  },
  {
    code: "US",
    name: "Estados Unidos",
    status: "blocked",
    minAge: 18,
    reason: "Sem parecer jurídico.",
  },
  {
    code: "PT",
    name: "Portugal",
    status: "blocked",
    minAge: 18,
    reason: "Sem parecer jurídico.",
  },
  {
    code: "GB",
    name: "Reino Unido",
    status: "blocked",
    minAge: 18,
    reason: "Sem parecer jurídico.",
  },
  {
    code: "DE",
    name: "Alemanha",
    status: "blocked",
    minAge: 18,
    reason: "Sem parecer jurídico.",
  },
];

export interface JurisdictionCheck {
  allowed: boolean;
  jurisdiction?: Jurisdiction;
  reason: string;
}

export function checkJurisdiction(code: string): JurisdictionCheck {
  const jurisdiction = JURISDICTIONS.find((j) => j.code === code.toUpperCase());
  if (!jurisdiction) {
    return { allowed: false, reason: "País sem cadastro: bloqueado por padrão." };
  }
  if (jurisdiction.status !== "allowed" || !jurisdiction.legalOpinionRef) {
    return { allowed: false, jurisdiction, reason: jurisdiction.reason };
  }
  return { allowed: true, jurisdiction, reason: jurisdiction.reason };
}
