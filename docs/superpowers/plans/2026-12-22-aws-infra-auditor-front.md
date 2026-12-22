# AWS Infrastructure Auditor Front — Plano de implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development ou superpowers:executing-plans para implementar tarefa a tarefa. Os passos usam checkbox (`- [ ]`).

**Objetivo:** painel Vue que lista relatórios do auditor, dispara scans, mostra findings filtráveis e compara duas execuções, consumindo a API `auditor serve`.

**Arquitetura:** SPA Vue 3 com três rotas. Uma camada `api/` tipada (fetch) é a única que conhece a URL `/api`; a lógica pura (filtros, ordenação, contagens) fica em `lib/` e é testada sem DOM. Componentes só exibem e emitem eventos. Em dev o Vite faz proxy de `/api` para o Go; no Docker o nginx faz o mesmo, por isso a API não precisa de CORS.

**Tech stack:** Node 22 LTS, npm, Vue 3 (`<script setup lang="ts">`), Vite, Vue Router 4, TypeScript estrito, Vitest + `@vue/test-utils` + `jsdom`, `vue-tsc`. Sem Pinia e sem biblioteca de UI: CSS próprio com variáveis.

**Spec:** [`docs/spec.md`](../../spec.md) e o contrato da API na Task 12 de `../aws-infra-auditor/docs/superpowers/plans/2026-12-22-aws-infra-auditor.md`.

## Restrições globais

- Pasta: `/home/juliofilizzola/Documentos/dev/aws-infra-auditor-front`.
- Pré-requisito: Task 12 do back pronta para a verificação manual. Os testes do front usam `fetch` mockado e não dependem do back.
- Nunca usar `v-html`. Todo dado da AWS é exibido por interpolação (escapada pelo Vue).
- Severidades e cores fixas: `CRITICAL` `#b91c1c`, `HIGH` `#ea580c`, `MEDIUM` `#ca8a04`, `LOW` `#2563eb`. Ordem de exibição: CRITICAL → LOW.
- Textos da interface em português do Brasil.
- `npm run test`, `npm run typecheck` e `npm run build` verdes ao fim de toda tarefa.
- Commits: só quando o Julio pedir; um commit por arquivo; formato `tipo: descrição` + `details:`, em inglês, sem referência a IA.

## Review Focus

1. **API fora do ar:** com o Go parado, cada tela mostra "Não foi possível falar com a API" e um botão "Tentar de novo", em vez de tela branca (Tasks 2, 5).
2. **Scan que falha ou conflita:** `failed` mostra a mensagem do back; `409` mostra "Já existe um scan em andamento" e não inicia polling duplicado (Task 4).
3. **Polling que não para:** sair da tela durante um scan encerra o polling; nenhuma requisição depois do unmount (Task 4).
4. **Listas vazias:** nenhum relatório, relatório sem findings e diff sem diferenças têm mensagem própria (Tasks 5–7).
5. **Dados hostis:** ResourceID ou tag com `<img src=x onerror=…>` aparece como texto (Task 6).

---

## Estrutura de arquivos

```
package.json, vite.config.ts, tsconfig*.json, index.html, .env.example
src/main.ts
src/App.vue                       # layout + <RouterView>
src/router.ts                     # rotas
src/styles.css                    # variáveis de cor, tabela, badges
src/api/types.ts                  # tipos espelhando o JSON do back
src/api/client.ts                 # funções fetch tipadas + ApiError
src/lib/findings.ts               # filtros, ordenação, opções de filtro
src/composables/useAsync.ts       # estado loading/error/data de uma chamada
src/composables/useScan.ts        # dispara scan e faz polling
src/components/SeverityBadge.vue
src/components/SummaryCards.vue
src/components/FindingsTable.vue
src/components/ScanForm.vue
src/components/ErrorState.vue
src/views/ReportsView.vue         # /
src/views/ReportDetailView.vue    # /reports/:id
src/views/DiffView.vue            # /diff?old=&new=
tests/…                           # espelha src/
Dockerfile, nginx.conf, docker-compose.yml, README.md
```

---

### Task 1: Scaffold, tipos e estilos base

**Arquivos:** criar com `npm create vite@latest . -- --template vue-ts`; ajustar `vite.config.ts`, `package.json`; criar `src/api/types.ts`, `src/styles.css`, `src/router.ts`, `src/components/SeverityBadge.vue`; teste `tests/components/SeverityBadge.spec.ts`

**Interfaces:**
- Produz (`src/api/types.ts`, nomes de campo idênticos ao JSON do back):
  ```ts
  export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  export const SEVERITIES: Severity[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
  export interface Finding { rule_id: string; severity: Severity; service: string; region: string; resource_id: string; message: string }
  export interface Resource { service: string; type: string; id: string; region: string; state?: string; tags?: Record<string, string> }
  export interface ScanError { scanner: string; region: string; message: string }
  export interface Report { generated_at: string; account_id: string; regions: string[]; summary: Partial<Record<Severity, number>>; findings: Finding[]; resources: Resource[]; errors: ScanError[] }
  export interface ReportSummary { id: string; generated_at: string; account_id: string; regions: string[]; summary: Partial<Record<Severity, number>> }
  export interface DiffResult { new: Finding[]; resolved: Finding[]; unchanged: number }
  export type ScanStatus = 'running' | 'done' | 'failed'
  export interface Scan { id: string; status: ScanStatus; report_id?: string; error?: string }
  export interface ScanRequest { regions: string; required_tags: string[] }
  ```
  Rotas: `{ path: '/', name: 'reports' }`, `{ path: '/reports/:id', name: 'report' }`, `{ path: '/diff', name: 'diff' }`.
  `SeverityBadge` prop `severity: Severity`.

- [ ] **Passo 1:** scaffold; `npm i vue-router`; `npm i -D vitest @vue/test-utils jsdom`. Scripts: `test: vitest run`, `typecheck: vue-tsc --noEmit`. `vite.config.ts`: `test.environment = 'jsdom'` e `server.proxy['/api'] = 'http://127.0.0.1:8080'`.
- [ ] **Passo 2: Teste que falha** — `SeverityBadge` com `HIGH` renderiza o texto `HIGH` e a classe `sev-high`.
- [ ] **Passo 3:** `npm run test` → FAIL.
- [ ] **Passo 4:** Implementar tipos, router (views provisórias), `styles.css` com as cores das restrições globais, `SeverityBadge`.
- [ ] **Passo 5:** `npm run test && npm run typecheck && npm run build` → PASS.

---

### Task 2: Cliente da API

**Arquivos:** criar `src/api/client.ts`, `src/composables/useAsync.ts`, `src/components/ErrorState.vue`; teste `tests/api/client.spec.ts`, `tests/composables/useAsync.spec.ts`

**Interfaces:**
- Consome: tipos da Task 1.
- Produz:
  ```ts
  export class ApiError extends Error { status: number /* 0 = rede */ }
  export function listReports(): Promise<ReportSummary[]>
  export function getReport(id: string): Promise<Report>
  export function getDiff(oldId: string, newId: string): Promise<DiffResult>
  export function startScan(req: ScanRequest): Promise<Scan>
  export function getScan(id: string): Promise<Scan>

  export function useAsync<T>(fn: () => Promise<T>): {
    data: Ref<T | null>; error: Ref<ApiError | null>; loading: Ref<boolean>; run: () => Promise<void>
  }
  ```
  `ErrorState` props `message: string`, emite `retry`.

- [ ] **Passo 1: Testes que falham** (`vi.stubGlobal('fetch', …)`)
  - `getReport('report-20261222-153000')` chama `/api/reports/report-20261222-153000` e devolve o JSON.
  - Resposta `404 {"error":"not found"}` → `ApiError` com `status 404` e `message 'not found'`.
  - `fetch` rejeita (rede) → `ApiError` com `status 0` e mensagem `Não foi possível falar com a API`.
  - `startScan` envia `POST` com `Content-Type: application/json` e o corpo serializado.
  - `getDiff('a','b')` monta `?old=a&new=b` com `URLSearchParams`.
  - `useAsync`: `loading` true durante a chamada; erro vai para `error` e `data` fica `null`.
- [ ] **Passo 2:** rodar → FAIL.
- [ ] **Passo 3:** Implementar. Base fixa `/api` (proxy cuida do host); ids passam por `encodeURIComponent`.
- [ ] **Passo 4:** rodar → PASS.

---

### Task 3: Lógica de findings

**Arquivos:** criar `src/lib/findings.ts`; teste `tests/lib/findings.spec.ts`

**Interfaces:**
- Produz:
  ```ts
  export interface FindingFilter { severities: Severity[]; service: string; region: string; text: string } // '' = todos
  export function filterFindings(list: Finding[], f: FindingFilter): Finding[]
  export function sortBySeverity(list: Finding[]): Finding[] // CRITICAL primeiro, depois resource_id
  export function filterOptions(list: Finding[]): { services: string[]; regions: string[] } // únicos, ordenados
  ```

- [ ] **Passo 1: Testes que falham** — filtro só por `['HIGH']`; por serviço + região juntos; `text` casa `resource_id`, `message` ou `rule_id`, sem diferenciar maiúsculas; filtro vazio devolve tudo; `sortBySeverity` não altera o array original; `filterOptions` sem repetidos.
- [ ] **Passo 2:** rodar → FAIL.
- [ ] **Passo 3:** Implementar funções puras.
- [ ] **Passo 4:** rodar → PASS.

---

### Task 4: Disparar scan com polling

**Arquivos:** criar `src/composables/useScan.ts`, `src/components/ScanForm.vue`; teste `tests/composables/useScan.spec.ts`, `tests/components/ScanForm.spec.ts`

**Interfaces:**
- Consome: `startScan`, `getScan`, `ApiError`.
- Produz:
  ```ts
  export function useScan(intervalMs = 2000, onDone?: (reportId: string) => void): {
    scan: Ref<Scan | null>; error: Ref<string | null>; busy: ComputedRef<boolean>
    start: (req: ScanRequest) => Promise<void>
  }
  ```
  Chama `onDone(reportId)` quando o status vira `done`. Para o polling em `done`, `failed`, erro de rede e `onUnmounted`.
  `ScanForm`: campos "Regiões" (texto, placeholder `us-east-1,sa-east-1 ou all`, vazio = região padrão) e "Tags obrigatórias" (texto, padrão `Owner,Environment`); emite `submit(req: ScanRequest)`; prop `disabled: boolean`.

- [ ] **Passo 1: Testes que falham** (`vi.useFakeTimers()`)
  - `start` → `running`; após 2 avanços de 2000 ms e `getScan` devolvendo `done` → `onDone('report-…')` chamado uma vez e nenhum `getScan` depois.
  - `getScan` devolve `failed` com `error: 'AccessDenied'` → `error.value === 'AccessDenied'`, polling parado.
  - `startScan` lança `ApiError` 409 → `error.value === 'Já existe um scan em andamento'`, nenhum polling.
  - Componente host desmontado durante `running` → nenhuma chamada a `getScan` depois.
  - `ScanForm`: tags `" Owner , Environment ,"` → emite `required_tags: ['Owner','Environment']`; botão desabilitado com `disabled`.
- [ ] **Passo 2:** rodar → FAIL.
- [ ] **Passo 3:** Implementar com `setTimeout` encadeado (não `setInterval`), para nunca sobrepor requisições.
- [ ] **Passo 4:** rodar → PASS.

---

### Task 5: Tela de relatórios (`/`)

**Arquivos:** criar `src/views/ReportsView.vue`, `src/components/SummaryCards.vue`; teste `tests/views/ReportsView.spec.ts`

**Interfaces:**
- Consome: `listReports`, `useAsync`, `useScan`, `ScanForm`, `ErrorState`, `SeverityBadge`.
- Produz: `SummaryCards` prop `summary: Partial<Record<Severity, number>>` (mostra as 4 severidades, ausente = 0).

Conteúdo: `ScanForm` no topo com status do scan ("Scan em andamento…", erro); tabela de relatórios (data local `pt-BR`, conta, regiões, contagem por severidade, link para `/reports/:id`); dois checkboxes por linha para escolher "antigo" e "novo" e botão "Comparar" que vai para `/diff?old=&new=` (habilitado só com dois escolhidos, o mais antigo vira `old`). Ao concluir um scan, recarrega a lista.

- [ ] **Passo 1: Testes que falham** (cliente mockado com `vi.mock('@/api/client')`)
  - Lista com 2 relatórios → 2 linhas, links corretos.
  - Lista vazia → "Nenhum relatório ainda. Rode o primeiro scan."
  - `listReports` lança `ApiError` status 0 → `ErrorState` com a mensagem; clicar "Tentar de novo" chama `listReports` de novo.
  - Selecionar 2 e clicar "Comparar" → `router.push` com `old` = o de `generated_at` menor.
  - Scan concluído → `listReports` chamado de novo.
- [ ] **Passo 2:** rodar → FAIL.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** rodar → PASS.

---

### Task 6: Tela de detalhe (`/reports/:id`)

**Arquivos:** criar `src/views/ReportDetailView.vue`, `src/components/FindingsTable.vue`; teste `tests/views/ReportDetailView.spec.ts`, `tests/components/FindingsTable.spec.ts`

**Interfaces:**
- Consome: `getReport`, `filterFindings`, `sortBySeverity`, `filterOptions`, `SummaryCards`.
- Produz: `FindingsTable` prop `findings: Finding[]` (já filtrados); colunas Severidade, Regra, Serviço, Região, Recurso, Mensagem.

Conteúdo: cabeçalho (conta, regiões, data), `SummaryCards`, filtros (checkbox por severidade, select de serviço e de região, busca de texto) e abas "Findings", "Inventário" (tabela de `resources` com tags como `chave=valor`) e "Erros" (só aparece se houver).

- [ ] **Passo 1: Testes que falham**
  - Report com 3 findings → 3 linhas, CRITICAL primeiro.
  - Desmarcar `LOW` esconde as findings LOW; contador "x de y findings" atualiza.
  - Report sem findings → "Nenhum problema encontrado".
  - Aba "Erros" ausente quando `errors` está vazio.
  - `FindingsTable` com `resource_id: '<img src=x onerror=alert(1)>'` → `wrapper.find('img').exists()` é `false` e o texto aparece literal.
  - `getReport` com 404 → "Relatório não encontrado" e link para `/`.
- [ ] **Passo 2:** rodar → FAIL.
- [ ] **Passo 3:** Implementar; filtros em `ref` reativo + `computed` sobre `filterFindings`.
- [ ] **Passo 4:** rodar → PASS.

---

### Task 7: Tela de comparação (`/diff`)

**Arquivos:** criar `src/views/DiffView.vue`; teste `tests/views/DiffView.spec.ts`

**Interfaces:** consome `getDiff`, `listReports`, `FindingsTable`.

Conteúdo: dois selects (antigo/novo) preenchidos por `listReports`, iniciados pelos query params; ao mudar, atualiza a URL com `router.replace`. Mostra "Novas (n)" e "Resolvidas (n)" com `FindingsTable`, e "Sem mudança: n".

- [ ] **Passo 1: Testes que falham**
  - Query `old=a&new=b` → `getDiff('a','b')` chamado; seções com as contagens.
  - Sem query → selects vazios, nenhuma chamada a `getDiff`, texto "Escolha dois relatórios".
  - Mesmo id nos dois → aviso "Escolha relatórios diferentes", sem chamada.
  - Diff sem diferenças → "Nada mudou entre as execuções".
- [ ] **Passo 2:** rodar → FAIL.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** rodar → PASS.

---

### Task 8: Docker, compose e README

**Arquivos:** criar `Dockerfile`, `nginx.conf`, `docker-compose.yml`, `.dockerignore`, `README.md`

- [ ] **Passo 1:** `Dockerfile` multi-stage: `node:22-alpine` com `npm ci && npm run build`; final `nginx:alpine` servindo `dist/`, com `nginx.conf` que faz `try_files $uri /index.html` (rotas da SPA) e `location /api/ { proxy_pass http://auditor:8080; }`.
- [ ] **Passo 2:** `docker-compose.yml` com dois serviços: `auditor` (build `../aws-infra-auditor`, comando `serve --addr 0.0.0.0:8080 --reports-dir /reports`, volumes `~/.aws:/home/nonroot/.aws:ro` e `./reports:/reports`, **sem** `ports`, só acessível pela rede do compose) e `front` (build `.`, `ports: ["127.0.0.1:8081:80"]`).
- [ ] **Passo 3:** README: dev (`auditor serve` + `npm run dev`), Docker (`AWS_PROFILE=<perfil> docker compose up`), aviso de que a API dispara scans com as suas credenciais e por isso o compose publica só em `127.0.0.1`.
- [ ] **Passo 4: Verificação manual (pedir o perfil AWS ao Julio antes):** `docker compose up --build`; em `http://127.0.0.1:8081` rodar um scan, abrir o relatório, rodar outro e comparar os dois. Conferir no console do navegador que não há erros.

---

## Cobertura da spec

| Requisito | Task |
|-----------|------|
| Listar relatórios com resumo | 5 |
| Disparar scan e acompanhar status | 4, 5 |
| Ver relatório com filtros, inventário e erros | 3, 6 |
| Comparar dois relatórios | 7 |
| Dados só pela API, sem credenciais no front | 2, 8 |

## Fora do escopo (de propósito)

- Autenticação no painel, gráficos de tendência entre vários relatórios, paginação da tabela (filtro no cliente aguenta alguns milhares de linhas), dark mode, exportar CSV.
