# Alterações aos ficheiros do projeto original

Registo de qualquer alteração a regras, agentes, skills, briefs, gates ou scripts que pertencem ao projeto original, ou seja, tudo o que **não** está em `aux-files_MovieMania-specs-USs/`. Os ficheiros gerados nesta pasta não são listados aqui.

Convenções: um registo por alteração, do mais antigo para o mais recente. Caminhos relativos à raiz `dev-harness-main`. Nenhuma alteração é commitada automaticamente (regra do projeto).

Contexto e decisões: [RegistoDecisoes.md](RegistoDecisoes.md) e [Passos_TesteGerarCodigo.md](Passos_TesteGerarCodigo.md).

---

## Resumo

| # | Data | Tipo | Ficheiros | Decisão | Estado |
|---|---|---|---|---|---|
| A1 | 2026-12-03 | Gate | `gates/lib.mjs`, `gates/run.mjs`, `gates/test/gates.test.mjs` | D1 | Feita, testada, commitada (`803a4e1`) |
| A2 | 2026-12-03 | Skill | `stacks/java/skills/java-testing-boot4.md` | D2 | Feita, commitada (`8f0fd05`) |
| A3 | 2026-12-03 | Script | `scripts/usage.mjs`, `scripts/lib/usage.mjs`, `scripts/test/usage.test.mjs` | D5 | Feita, testada, commitada (`85f40dc`) |
| A5 | 2026-12-04 | Script | `scripts/lib/adapters.mjs`, `scripts/setup.mjs`, `scripts/test/adapters.test.mjs` | R1 | Feita, testada, commitada |
| A6 | 2026-12-04 | Exemplo | `examples/contracts/scripts/generate-ts.mjs` | FE | Feita, commitada |
| A7 | 2026-12-04 | Config | `.gitignore` | - | Feita, commitada |
| A8 | 2026-12-07 | Exemplo + gate | `examples/frontend/package.json`, `package-lock.json`, `.npmrc`, `gates/angular-pin.mjs`, `gates/run.mjs`, `gates/test/gates.test.mjs` | FE-1 F2 | Feita, testada (branch `dev-harness-mor`) |
| A9 | 2026-12-07 | Gates | `gates/ac-coverage.mjs`, `gates/lib.mjs` (`isMain`), `gates/i18n-parity.mjs`, `gates/no-handwritten-dtos.mjs` | R1, achado | Feita, testada |
| A10 | 2026-12-07 | Skills e briefs | `stacks/java/skills/java-testing-boot4.md`, `stacks/java/skills/java-modulith-backend.md`, `stacks/angular/skills/angular-generated-client.md`, `core/briefs/readiness.md`, `core/briefs/analyst.md`, `core/briefs/frontend.md` | R1, R1b-1, FE-1 | Feita, **sem validação em runs** |
| A11 | 2026-12-07 | Integração | **Fusão de `dev-harness-main-original`** (branch `integrar-original`): ver secção A11 | - | Feita, 73 testes a passar, por rever |

Alterações previstas (ainda não feitas): nenhuma. Achados sem alteração: ver A4.

---

## Registos

### A1: Gate Maven em Windows (D1)

- **Data:** 2026-12-03
- **Problema:** `gates/run.mjs` invocava `./mvnw` com `shell: true`. Em Windows (cmd.exe) falha com `'.' is not recognized as an internal or external command` (reproduzido).
- **Alteração:**
  - `gates/lib.mjs`: nova função `mavenWrapper(platform = process.platform)`, devolve `mvnw.cmd` em `win32` e `./mvnw` nos restantes sistemas.
  - `gates/run.mjs`: importa `mavenWrapper` e usa-o em `cmd('mvn verify', mavenWrapper(), ['-B', 'verify'])`.
  - `gates/test/gates.test.mjs`: novo teste `maven wrapper is mvnw.cmd on Windows and ./mvnw elsewhere`.
- **Impacto:** só muda o comportamento em Windows, onde antes o gate Java não corria. Linux e Mac inalterados.
- **Verificação:** `node --test gates/test` com 4 testes a passar; `mvnw.cmd -v` em `examples/backend` com saída 0 e Maven 3.9.11 / Java 21. O `mvnw.cmd -B verify` completo ainda não foi corrido.
- **Notas:** a documentação (`README.md`, `examples/README.md`, `examples/contracts/README.md`, `docs/PILOT.md`) continua com `./mvnw`; não foi alterada. Em Windows usar `.\mvnw.cmd`.
- **Sugestão para o projeto original:** se o harness for usado em Windows, atualizar os exemplos de comandos ou indicar a diferença.

### A2: Exceção condicional ao H2 na skill de testes Java (D2)

- **Data:** 2026-12-03
- **Problema:** `stacks/java/skills/java-testing-boot4.md` exige Testcontainers e proíbe H2; o PC do POC não tem Docker. Sem ajuste o agente Backend recebia instruções contraditórias.
- **Alteração:** acrescentada uma exceção condicional: H2 em modo de compatibilidade com a base de produção só é permitido se existir um ADR aceite em `contracts/architecture/adr/` que o registe. Sem ADR, a regra original mantém-se.
- **Impacto:** afeta todos os projetos que usem esta skill, mas só quando existir o ADR. No POC o ADR é `poc\contracts\architecture\adr\0001-poc-h2-postgresql-mode-for-tests.md`.
- **Baseline:** as runs R1–R6 partem desta versão da skill. Alterações posteriores à skill são variáveis das experiências (R3) e devem ser registadas aqui.
- **Verificação:** alteração só de texto; `node --test gates/test` e `node --test scripts/test` passam.

### A3: Script de medição de tokens e custo (D5)

- **Data:** 2026-12-03
- **Alteração:** novos `scripts/usage.mjs` (CLI), `scripts/lib/usage.mjs` (lógica) e `scripts/test/usage.test.mjs` (5 testes). Uso: `node scripts/usage.mjs <session-id|caminho> [--sessions-dir <dir>] [--since <ISO>] [--until <ISO>] [--json]`. Lê `~/.copilot/session-state/<id>/events.jsonl`.
- **Saída:** por modelo, chamadas, tokens (entrada, saída, cache), custo, duração, linhas ignoradas, e uma linha de tabela de métricas. O uso de subagentes está incluído sob o respetivo modelo; `--since/--until` permite medir uma tarefa dentro de uma sessão longa (a medição é por tarefa, não por agente).
- **Limitações:** o custo vem em nanoAIU (unidade da ferramenta, sem moeda). "tokens in" soma entrada, cache lido e cache escrito (a cache domina). O formato do log é interno e pode mudar. Uma janela com um só evento mostra duração 0.
- **Verificação:** `node --test scripts/test` (17 testes) e `node --test gates/test` (4) passam; corrido sobre uma sessão real com resultado coerente.

### A4: Achados sem alteração ao projeto original

- **`examples/contracts/scripts/generate-ts.mjs`:** chama `npx` sem shell; em Windows falha com código 1 e sem mensagem (`npm run generate:ts`). Mesma causa que A1. Só serve o frontend, por isso não foi corrigido nem bloqueia o teste de BE. Sugestão: `shell: process.platform === 'win32'` no `spawnSync`.
- **`examples/contracts/pom.xml`:** o `openapi-generator` só tem a execução `example`. Um novo `openapi/people.yaml` não gera DTOs sem acrescentar uma execução (`inputSpec`, `modelPackage`). O brief do Analyst não cobre este passo. Tratado na cópia `poc\contracts`, não no original.
### A5: `setup.mjs` gera `.harness/gates.mjs` inválido em Windows (corrigido em 2026-12-04)

- **Data:** 2026-12-03 (detetado na R1 pelo agente Backend)
- **Problema:** `scripts/setup.mjs` escreve o caminho do harness dentro de uma string JavaScript sem o escapar. Em Windows, `'C:\AgentsTestePOC_Santander\dev-harness-main/gates/run.mjs'` perde as barras invertidas (`\A`, `\d` são sequências de escape) e o Node procura `...\backend\AgentsTestePOC_Santanderdev-harness-main\gates\run.mjs`. O comando oficial `node .harness\gates.mjs` falha. O comando equivalente `node <harness>\gates\run.mjs --stack java --us <US>` funciona.
- **Impacto:** o fluxo documentado (`README.md`, `core/briefs`, prompts do `setup`) depende deste ficheiro. Em Windows nenhum agente consegue correr o gate "oficial".
- **Sugestão:** escrever o caminho com `JSON.stringify(...)` ou `pathToFileURL`, e acrescentar um teste ao `scripts/test`. Também em `scripts/lib/adapters.mjs` (prompts com caminhos). **Corrigido (opção 1, aprovada):** nova função `gatesLauncher(harness, stack)` em `scripts/lib/adapters.mjs` que usa `JSON.stringify` para escrever o caminho; `setup.mjs` usa-a; novo teste `scripts/test/adapters.test.mjs` (importa o launcher gerado com um caminho Windows com espaços e verifica o argumento). 22 testes passam (gates + scripts). `setup.mjs` voltou a correr em `poc\backend` e `node .harness\gates.mjs` dá `PASS mvn verify`. Em Linux e Mac o comportamento não muda. **Impacto na medição:** a R1 perdeu tempo com este bug; a partir da R1b/R2 o gate oficial funciona, e é a única diferença de infraestrutura face à R1.
### A6: `generate-ts.mjs` em Windows (2026-12-04, achado A4 corrigido)

- **Problema:** `spawnSync('npx', ...)` sem shell falha em Windows (`npx` é um `.cmd`): `npm run generate:ts` terminava com código 1 e sem mensagem. Passou a bloquear o frontend, que só pode usar o cliente TS gerado.
- **Alteração:** `shell: process.platform === 'win32'` no `spawnSync` de `examples/contracts/scripts/generate-ts.mjs` (original do harness, a pedido do responsável) e na cópia `poc/contracts/scripts/generate-ts.mjs`. Linux e Mac inalterados.
- **Verificação:** `npm run generate:ts` em `poc\contracts` gera `ts/people.d.ts` com as 4 operações (`listPeople`, `createPerson`, `getPerson`, `updatePerson`).

### Ambiente: Node 22 em paralelo (2026-12-04)

O Angular 22 exige Node 22.12 ou superior; o PC tinha Node 20.20.2. Com autorização do responsável, instalou-se o Node 22.23.5 (zip oficial, SHA-256 verificado) em `%LOCALAPPDATA%\Programs\node22`, **sem substituir o Node 20**, que continua o predefinido (os gates e scripts do harness usam-no). Para o frontend: `$env:PATH="$env:LOCALAPPDATA\Programs\node22;$env:PATH"` na sessão. Não há alterações a ficheiros do projeto original.
### A7: `build/` no `.gitignore` do harness (2026-12-04)

- **Problema:** o Spring Modulith (processador de anotações) escreve `build/generated-spring-modulith/javadoc.json` quando o VS Code compila o backend, e a pasta aparecia como alteração por commitar no harness.
- **Alteração:** `build/` acrescentado ao `.gitignore` (junto a `target/` e `dist/`). O ficheiro gerado não foi commitado.

### A8: pin exato do Angular no esqueleto e gate `angular-pin` (2026-12-07)

- **Problema:** o `POLICY.md` exige "Angular 22 (pin the exact 22.x version)", mas `examples/frontend/package.json` tinha `^22.3.0`. O agente Frontend herdou-o (achado F2 do Reviewer).
- **Alteração:** `@angular/*` fixados nas versões já resolvidas no lockfile (22.3.2; `build` e `cli` em 22.3.0), no `package.json` e na raiz do `package-lock.json`; novo `.npmrc` com `save-exact=true`. Novo gate `gates/angular-pin.mjs` (exige versão exata 22.x em todos os `@angular/*`), ligado ao `gates/run.mjs --stack angular`, com teste.
- **Impacto:** só projetos Angular. A mesma mudança foi aplicada à cópia `poc/frontend`.

### A9: gates em Windows e `ac-coverage` por US (2026-12-07)

- **`ac-coverage`:** quando a US tem id no título (`# US-006: ...`) exige a referência qualificada (`US-006/AC-01`, `US-006-FE/AC-01`). Sem id mantém o comportamento antigo. Resolve o achado da R1 (`AC-01` de US diferentes cobriam-se mutuamente). Verificado nas 4 US reais do POC, com teste novo.
- **Modo autónomo dos gates:** `import.meta.url === file://${argv[1]}` nunca é verdadeiro em Windows, por isso `node gates/ac-coverage.mjs ...` não imprimia nada (e o mesmo nos outros três gates). Nova função `isMain` em `gates/lib.mjs` (com `pathToFileURL`) usada nos 4 gates, com teste.

### A10: melhorias de texto às skills e briefs (2026-12-07)

Cada linha liga-se a um defeito observado; **não foram validadas com runs** (decisão do responsável: sem testes de desempenho dos agentes).

| Ficheiro | Acrescento | Origem |
|---|---|---|
| `java-testing-boot4.md` | isolamento da BD por contexto (`${random.uuid}`), teste de ordenação que prove numérico vs texto, cobrir defaults dos DTOs gerados, `ac-coverage` qualificado | R1 e R1b-1: 21 falhas da suite; defeito B de R1b-1 |
| `java-modulith-backend.md` | negação por omissão e cobertura de outros caminhos, corpos de erro só com códigos e defaults dos DTOs, code points, datas e `Clock`, run-record | R1 e R1b-1 (defeitos B de segurança, `fieldErrors: []`, datas antigas) |
| `angular-generated-client.md` | pin exato, tipos apenas gerados, armadilhas: `type="date"`, `history.state`, "em branco", cancelamento de pedidos, colisão de rotas, foco, verificar em browser | FE-1 (Reviewer F1 a F6) |
| `readiness.md` | dois níveis ("pronto para modelar" e "pronto para implementar"); ASSUMPTION decidida não bloqueia | impasse Readiness/Analyst (Fase 2) |
| `analyst.md` | campo `Contract version` só com `x.y.z`; ACs para a camada alvo; UI fora de âmbito sem ids `AC-nn`; lacunas do contrato como pergunta aberta | driver preso em `model`; ACs de ecrã; lacuna do papel no FE |
| `frontend.md` | lista de gates completa (`i18n-parity`, `angular-pin`, `ac-coverage`) | A8 |
### A11: integração das alterações de `dev-harness-main-original` (2026-12-07)

O original (pasta sem Git, intocada) foi importado para a branch `upstream-original` (commit `1b17b54`, sobre o commit inicial `b84d820`) e fundido a três vias na branch `integrar-original`, criada a partir de `dev-harness-mor`.

- **Do original** (95 ficheiros novos, 33 alterados, 12 apagados): gates novos (`socket-pattern`, `socket-pattern-java`, `frontend-business-rules`, `spring-config-yaml`, `coding-guidelines`, `security-review`, `conventional-commit`, `contracts-mode`), skills (`coding-guidelines`, `conventional-commit`, `backend-security-review`, `socket-pattern`) instaladas por `setup.mjs`, modo de contratos `repo|backend`, `examples/two-repo`, exemplo de backend hexagonal, `POLICY.md` novo, `driver.mjs`, briefs e `run-record.json`. Apagou `.github/agents/*` (passam a ser gerados por `setup.mjs`). **Desceu o Angular para 21** (TypeScript 5.9, Vitest 4, `angular-eslint` 21).
- **Conflitos resolvidos (11 ficheiros):**

| Ficheiro | Resolução |
|---|---|
| `.gitignore` | ambos: `build/` e `.local-private/` |
| `scripts/setup.mjs`, `scripts/lib/adapters.mjs` | versão do original (modo de contratos, `installSkills`) com a nossa função `gatesLauncher` (testada), que aceita o modo e reencaminha `--record`. **O original corrigiu o mesmo bug dos caminhos em Windows (A5) em paralelo.** |
| `gates/run.mjs` e teste | todos os gates novos do original, mais `angular-pin` e `mvnw.cmd` em Windows (o original ainda usa `./mvnw`) |
| `core/briefs/frontend.md` | linha de gates do original com `angular-pin` e `ac-coverage` |
| `core/briefs/readiness.md` | os dois níveis (nosso) e o parágrafo de skills obrigatórias (original) |
| `stacks/java/skills/java-modulith-backend.md` | versão do original (Socket Pattern, módulos) mais as nossas 5 linhas (negação por omissão, códigos de erro, code points, datas, run-record) |
| `stacks/angular/skills/angular-generated-client.md` | versão do original (Angular 21, Socket Pattern, regras no backend) com pin exato, aliases de tipos, `ac-coverage` e o nosso bloco de armadilhas, ajustado ("verificações no cliente são conveniência, nunca a regra") |
| `examples/frontend/package.json` e `package-lock.json` | Angular 21 do original, **com pin exato** nas versões que o lockfile dele já resolvia (21.2.27; `build` e `cli` 21.2.31). `.npmrc` com `save-exact` mantido |

- **Ajustes aos gates, para Windows e coerência:** `angular-pin` lê a versão major do `POLICY.md` (agora 21) e passa a "não aplicável" sem dependências Angular; novo `relPosix` em `gates/lib.mjs` normaliza os separadores nas mensagens dos 4 gates do original (`socket-pattern`, `socket-pattern-java`, `frontend-business-rules`, `spring-config-yaml`); o teste do runner Java ganha um `mvnw.cmd` falso. **3 testes do original falhavam em Windows antes da fusão** (confirmado correndo o original puro); passam todos agora (73/73).
- **Sem alterar nada em `dev-harness-main-original`.**