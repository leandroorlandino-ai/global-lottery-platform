# Regras do projeto para agentes de código

Leia também `AGENTS.md` (regras do Next.js 16) e `docs/ARQUITETURA.md`.

## Invioláveis

- Esta versão é **somente demonstração**. Nunca habilite pagamento real, prêmio real ou compra real de bilhete.
- Nunca invente endpoints, parâmetros ou respostas da LTech. O adaptador real só é escrito a partir da documentação oficial.
- Nunca gere imagem de bilhete sem a marca "SIMULAÇÃO". Imagens reais virão da LTech, nunca do nosso código.
- Todo país começa bloqueado. O Brasil fica bloqueado até aprovação jurídica expressa do proprietário.
- Dinheiro sempre em centavos inteiros e em partidas dobradas. Transações nunca são apagadas: correções entram como estorno.
- Toda operação externa leva chave de idempotência.

## Processo

- Trabalhe em branch própria e abra Pull Request. Nunca publique em produção sem autorização expressa do proprietário.
- Antes de pedir revisão: `npm run check` e `npm run build` precisam passar.
- Escreva o resumo do Pull Request em linguagem simples: o proprietário não é programador.
- Mudanças em dinheiro, bilhetes, segurança ou compliance exigem revisão humana de engenheiro sênior.
- Registre decisões em `docs/DECISOES.md`.
