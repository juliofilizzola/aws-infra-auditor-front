# AWS Infrastructure Auditor — Front

Painel web para o [AWS Infrastructure Auditor](../../aws-infra-auditor/docs/spec.md).

## Decisões

- Stack: Vue 3 + TypeScript + Vite.
- Dados: vêm da API do back (`auditor serve`, Task 12 do plano do back). O front nunca fala com a AWS e nunca recebe credenciais.
- Projeto separado: `/home/juliofilizzola/Documentos/dev/aws-infra-auditor-front`.

## Escopo funcional

- Listar relatórios gerados, com resumo por severidade.
- Disparar um novo scan (regiões e tags obrigatórias) e acompanhar o status até terminar.
- Ver um relatório: resumo, findings com filtro por severidade, serviço, região e busca de texto, inventário e erros de scan.
- Comparar dois relatórios: findings novas e resolvidas.

## Contrato da API

Definido na Task 12 de `aws-infra-auditor/docs/superpowers/plans/2026-12-22-aws-infra-auditor.md`. Esse documento é a fonte da verdade; os tipos do front espelham o JSON de lá.
