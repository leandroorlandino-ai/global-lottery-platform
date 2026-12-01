# Arquitetura

O documento completo de arquitetura técnica (v0.1, 01/12/2026) é mantido como documento editável:
<https://claude.ai/artifact/WnghByeSW6BF45GDVqzXPp>

Ele cobre: escopo e princípios, arquitetura e stack, mapa de módulos (16 funcionais e 9 transversais),
modelo de dados (68 tabelas em 9 grupos), fluxo operacional com 7 portões, desenho da integração com
a LTech, as 50 perguntas para a LTech, compliance, riscos, roadmap em 10 fases e 4 portões, e as
decisões pendentes do proprietário.

## O que este MVP já implementa do documento

| Item do documento | Onde está no código |
| --- | --- |
| Princípio 1, nega por padrão | `src/domain/jurisdictions.ts` |
| Princípio 2, nenhum bilhete sem prova | `src/domain/ticket-state.ts`, `src/domain/supplier/evidence.ts` |
| Princípio 3, dinheiro em partidas dobradas | `src/domain/ledger.ts`, `src/domain/money.ts` |
| Princípio 4, fornecedor substituível | `src/domain/supplier/port.ts`, `src/domain/supplier/simulator.ts` |
| Princípio 5, repetir nunca duplica | chaves de idempotência no razão e no simulador |
| Princípio 6, ambientes separados | `src/domain/env-guard.ts`, `src/proxy.ts` |
| Princípio 7, tudo auditável | `src/domain/audit.ts` |
| Fusos e horário de verão | `src/domain/schedule.ts` e seus testes |
| Portões do checkout | `src/domain/compliance.ts` |

## O que ainda não existe

Banco de dados (Supabase), autenticação real, KYC real, pagamentos reais, adaptador da LTech,
backoffice com SSO e permissões, afiliados, relatórios financeiros e monitoramento. Cada item tem a sua
fase no roadmap.
