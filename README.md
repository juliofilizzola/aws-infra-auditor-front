# AWS Infrastructure Auditor Front

Painel Vue 3 + TypeScript que lista relatórios do auditor, dispara scans, mostra findings filtráveis e compara duas execuções. Consome a API do `auditor serve` (repositório `../aws-infra-auditor`).

## Desenvolvimento

1. Em `../aws-infra-auditor`, suba a API: `auditor serve` (escuta em `127.0.0.1:8080`).
2. Neste repositório: `npm ci` e `npm run dev`.
3. Abra a URL que o Vite mostrar. O Vite faz proxy de `/api` para `http://127.0.0.1:8080`.

Outros comandos: `npm run test`, `npm run typecheck`, `npm run build`.

## Docker

```bash
mkdir -p reports
AWS_PROFILE=<perfil> docker compose up --build
```

O serviço `auditor` roda com o seu usuário do host (`UID`/`GID`, padrão 1000) para ler `~/.aws` e gravar em `./reports`. Se o seu usuário for diferente, exporte `UID` e `GID` antes de subir.

Abra `http://127.0.0.1:8081`. O nginx serve a SPA e repassa `/api/` para o serviço `auditor`, que não publica portas. Os relatórios ficam em `./reports` e `~/.aws` é montado somente leitura.

Como `~/.aws` é somente leitura, perfis SSO cujo token precise ser renovado exigem rodar `aws sso login` no host antes do `docker compose up`.

## Aviso de segurança

A API dispara scans na AWS com as suas credenciais. Por isso o compose publica a porta apenas em `127.0.0.1`: não exponha `8081` na rede nem em `0.0.0.0`.
