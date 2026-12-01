# Global Lottery Platform (nome provisório)

Plataforma de intermediação da compra de bilhetes oficiais de loteria, por meio de fornecedor
terceirizado (LTech).

**Estado atual: demonstração (MVP v0.1).** Nenhuma venda, pagamento ou bilhete é real. As loterias são
fictícias, o fornecedor é um simulador e toda imagem de bilhete sai marcada como "SIMULAÇÃO". O
documento de arquitetura (v0.1) está em `docs/ARQUITETURA.md`.

## O que esta versão mostra

- Site institucional, catálogo e calendário de sorteios com fuso de cada loteria (inclui horário de verão).
- Volante com surpresinha e validação das regras de cada jogo.
- Checkout com os portões de compliance: país (nega por padrão; Brasil bloqueado), idade, KYC, autoexclusão, limite diário e horário de corte.
- Fornecedor simulado com quatro cenários: normal, falha, divergência e sem resposta.
- Ciclo de vida do bilhete: só um bilhete **Confirmado** antes do corte participa do sorteio; o resto é reembolsado.
- Resultado conferido em duas fontes, apuração e prêmios simulados.
- Backoffice com razão contábil em partidas dobradas (soma sempre zero) e trilha de auditoria encadeada por hash.

Os dados da demonstração ficam no navegador de quem usa (localStorage). Ainda não há banco de dados:
o Supabase entra na próxima etapa.

## Regras que o código impõe

- `APP_ENV=production` ou uma chave real de pagamento (`sk_live_...`) fazem o build falhar (`src/domain/env-guard.ts`).
- Sem `DEMO_USER` e `DEMO_PASSWORD`, o site publicado responde "demonstração protegida" e não abre (`src/proxy.ts`).
- O renderizador de imagens de bilhete só existe no simulador e não tem opção para remover a marca d'água.
- Nenhum endpoint da LTech foi presumido: `src/domain/supplier/port.ts` é um contrato nosso, e o adaptador real será escrito a partir da documentação oficial.

## Como rodar no computador

Requer Node.js 22 ou mais novo.

```bash
npm ci
npm run dev        # abre em http://localhost:3000 (sem senha em desenvolvimento)
npm run check      # lint, tipos e testes automáticos
npm run build      # build de produção
```

## Como publicar a demonstração na Vercel

1. Em vercel.com, entre com a conta do GitHub e escolha **Add New → Project**.
2. Importe o repositório `global-lottery-platform`. A Vercel detecta Next.js sozinha.
3. Em **Environment Variables**, crie `DEMO_USER` e `DEMO_PASSWORD` (escolha uma senha forte).
4. Clique em **Deploy**. Cada mudança aprovada na branch `main` é publicada de novo automaticamente.

Este projeto da Vercel é o ambiente de **demonstração**. A produção real será outro projeto, criado só
depois do Portão 4 (licença, pareceres, contrato com a LTech e autorização expressa do proprietário).

## Estrutura

```
src/domain/        regras de negócio puras e testadas (jogos, calendário, compliance, estados do bilhete,
                   razão contábil, auditoria, resultados, simulador do fornecedor)
src/state/         estado da demonstração no navegador
src/components/    telas
src/app/           páginas (Next.js App Router)
src/proxy.ts       senha da demonstração
docs/              arquitetura e registro de decisões
```

## Processo

Mudanças entram por branch e Pull Request, com testes automáticos (GitHub Actions) e revisão. Código que
mexe com dinheiro, bilhetes, segurança ou compliance exige revisão humana de um engenheiro sênior
independente antes de qualquer operação real.
