# Passos para testar a geração de código BE (Java) a partir das specs e US

Objetivo: medir **qualidade, custo e velocidade** dos agentes do harness (Readiness → Analyst → Backend → Reviewer) numa **fatia pequena** do projeto de exemplo, para depois otimizar briefs, skills e modelos. Não se pretende gerar a aplicação completa.

Estado: decisões D1–D6 (secção 7) e `ASSUMPTION` (secção 6.2) aprovadas. O que está marcado `PROPOSTA` (correções do frontmatter em 4.1 e metas em 6.1) continua por confirmar.

---

## 1. O que foi analisado

### 1.1 Conteúdo de `aux-files_MovieMania-specs-USs`

| Pasta | Conteúdo | Utilidade para o teste |
|---|---|---|
| `GeneratedUserStories/` | 9 US (uma por ecrã), 49 FR, 59 ACs em Given/When/Then, frontmatter com `capabilities`, `business_rules`, `scenarios`, `ambiguities`. Todas `status: draft_review_required` e `implementation_readiness: blocked`. | **Entrada principal** do teste. |
| `specs/functional/` | 13 capacidades, 24 regras (`BR-*`), 30 cenários (`SC-*`), atores, domínio. | Entrada: regras e cenários citados pelas US. |
| `specs/analysis/ambiguities.yaml` | Ambiguidades `AMB-F-001..014` (+ 13 de alcançabilidade `AMB-DEP-*`). | Entrada: decisões humanas a fechar. |
| `specs/functional/review-model.yaml`, `specs/docs/functional-review.md` | Modelo curado e checkpoint de revisão funcional (pendente). | Consulta humana. |
| `specs/technical/entities.yaml` | Entidades `Movie`, `MovieGenre`, `Person`, `PersonMovieRole`, `PersonRole`, `UserMovieRating` (+ `User`). | Fonte do modelo de dados da fatia. |
| `specs/technical/*`, `specs/dependencies/*`, `specs/analysis/extraction/*` | Inventários e grafos de 1 MB a 30 MB (ex.: `MovieMania_inventory.yaml` 21 MB, `MOD-002-source-model.json` 31 MB). | **Não dar aos agentes.** Estouram contexto e custo sem ganho. Só para consulta humana pontual. |

Domínio: catálogo de filmes e pessoas (OutSystems) com sign-in/registo, listagem/pesquisa/ordenação de filmes, manutenção de filmes e pessoas, classificação (rating) e atribuição de elenco/equipa.

### 1.2 Como o harness consome isto

Fluxo (`README.md`, `core/briefs/*`): **Readiness (DoR) → Model (Analyst, repo `contracts`: OpenAPI + `functional/US-xxx.md` + ADR) → aprovação humana + publicação do contrato → Backend → gates → Reviewer → aprovação (DoD) → Delivery**.

`scripts/intake.mjs` já converte `specs/` + `GeneratedUserStories/` em `contracts/functional/US-*.md`. Só marca uma US como pronta se estiver aprovada em `decisions.json` e **todas** as suas ambiguidades tiverem decisão (ou `ASSUMPTION: ...`). Executei o intake em modo de teste (saída descartada): 9 US lidas, **0 prontas**, todas `BLOCKED` por aprovação, ambiguidades por decidir e estado `pending_human_review` das specs.

---

## 2. Constatações que afetam o teste (resolver antes de medir)

| # | Constatação | Evidência | Impacto | Ação |
|---|---|---|---|---|
| C1 | **As referências das US às specs estão desfasadas.** Os IDs existem, mas apontam para outro conteúdo. | US-006 cita `CAP-006` (spec: "Rate a movie"; "Browse people" é `CAP-007`), `SC-013` (spec: "Reject future-year nonzero takings"; "Read people" é `SC-016`) e `AMB-F-005` (spec: regex de password). US-008 cita `SC-014/015/016` (spec: rating/people; as certas são `SC-017/018/019`) e `AMB-F-005/007` (certas: `AMB-F-003/006/012`). | O intake só verifica **existência** do ID, por isso passa e copia para a secção "Rules" descrições **erradas**. O agente Analyst/Backend receberia contexto falso e a medição de qualidade ficava inquinada. | Corrigir o frontmatter **numa cópia** das US da fatia (tabela em 4.1). Não alterar os originais. |
| C2 | Specs e US não partilham o mesmo snapshot (`0d69…` nas US, `099d…` no `manifest.yaml`) e os links das US apontam para `docs/specs/...`, que neste layout não existe (`specs/` está na raiz). A revisão funcional diz 14 questões; o README das US diz 12. | `GeneratedUserStories/README.md`, `specs/manifest.yaml` | Confirma C1; evidências não navegáveis. | Registar como limitação; usar as specs (mais recentes) como fonte de verdade. |
| C3 | O intake gera um módulo **por ecrã** (`mainflow-person`, `mainflow-persondetails`), não utilizável como pacote Java nem como módulo Modulith coerente. | Saída do intake (`Module: mainflow-persondetails`) | Duas US do mesmo domínio ficariam em módulos diferentes. | Editar `Module:` para `people` nas duas US depois do intake. |
| C4 | `gates/run.mjs` invoca `./mvnw` com `shell: true`; em Windows falha: `'.' is not recognized as an internal or external command` (reproduzido). | `gates/run.mjs` (`cmd('mvn verify', './mvnw', ...)`) | O gate principal não corre no vosso ambiente. | Corrigir o gate para usar `mvnw.cmd` em `win32` (com teste em `gates/test`) **ou** correr `.\mvnw.cmd -B verify` manualmente e registar. Decidir antes da Fase 0 (ver 7). |
| C5 | O gate `ac-coverage` só procura `AC-nn` em qualquer ficheiro de teste. `AC-01` da US-006 e `AC-01` da US-008 são indistinguíveis. | `gates/ac-coverage.mjs` | Cobertura pode dar falso positivo; não serve como única métrica de qualidade. | Reviewer verifica tags qualificadas `US-006/AC-01`; a métrica de cobertura é calculada à parte (secção 5). |
| C6 | As ACs misturam comportamento de BE com UI ("controlo visível", "abre o ecrã", "mensagem apresentada"). `ac-coverage` exige teste para **todas** as ACs do ficheiro. | US-006 AC-04/05/06, US-008 AC-06/07 | ACs só de frontend ficariam sem teste de BE e reprovariam o gate. | O Analyst reescreve a US para ACs de API e move o que é UI para uma secção "Fora do âmbito BE" **sem usar ids `AC-nn`** (ver 4.1). |
| C7 | Docker não está instalado (`docker: NOT FOUND`). A skill `java-testing-boot4` pede Testcontainers e proíbe H2 como substituto. | Verificação do ambiente; `stacks/java/skills/java-testing-boot4.md` | Conflito entre skill e ambiente: o agente ou falha ou improvisa. | Decidir persistência para o POC (ver 7) e refletir num ADR/ajuste da skill **antes** de medir. |
| C8 | O template de contracts só tem o módulo `example`: `pom.xml` fixa `openapi/example.yaml` e o package `com.example.contracts.example`. | `examples/contracts/pom.xml`, `package.json` (`mocks`) | Um novo `openapi/people.yaml` não gera DTOs sem alterar o pom. O brief do Analyst não cobre isto. | Passo de preparação humano (Fase 0) ou instrução explícita no brief. Registar como achado do teste. |
| C9 | Autenticação: a política exige BFF OAuth2 com sessão. As US só dependem de papéis (`Registered`, `OSMDbAdmin`). Os IdP/papéis reais são desconhecidos (`AMB-F-001/003`). | `POLICY.md`, `ambiguities.yaml` | Fora do âmbito da fatia. | Fatia assume papéis vindos do contexto de segurança, testados com utilizadores simulados; BFF/OIDC fica de fora (ver 7). |
| C10 | `run-record.json` não tem campos de custo/tempo. | `core/templates/run-record.json` | Sem onde registar as métricas pedidas. | Usar um registo de métricas à parte (secção 5); eventual extensão do template fica como melhoria. |

---

## 3. Fatia recomendada

### 3.1 Escolha: módulo `people` = US-006 + US-008

| Critério | US-006 Browse people | US-008 View/create/update person |
|---|---|---|
| Confiança da fonte | alta | alta |
| Ambiguidades (corretas) | `AMB-F-011`, `AMB-F-003` | `AMB-F-003`, `AMB-F-006`, `AMB-F-012` |
| Entidade | `Person` (Id, Name, Surname, DateOfBirth, DateOfDeath) | idem |
| Dependências de outras US/módulos | nenhuma | nenhuma |
| Comportamento BE testável | listagem, formato das datas | leitura por id, validação de datas, autorização de escrita, persistência |

Porquê: é a fatia mais **fechada e de maior confiança** (uma só entidade, sem eventos entre módulos, sem IdP, sem email, sem segurança duvidosa) mas com regras reais para exercitar os agentes: invariantes de datas (`BR-010`, `BR-011`), autorização por papel, tratamento de erros e contrato OpenAPI. Reduz o ruído de especificação, que ficaria a dominar a medição noutras US.

Resultado esperado (indicativo, quem decide é o Analyst): `openapi/people.yaml` com listagem, leitura por id e criação/atualização de pessoa; módulo Modulith `people`; ~10–15 testes.

### 3.2 O que fica de fora

- US-001..004 (identidade, OTP, registo): defeitos de segurança suspeitos (`AMB-F-002`), IdP externo, email.
- US-005 e US-009: dependem de filmes, papéis e ratings (vários módulos).
- Importações iniciais (`CAP-010`), logout, frontend, BFF/OIDC.

### 3.3 Extensões opcionais (depois de medir a fatia base)

| Run | Fatia | Para que serve |
|---|---|---|
| **B** | `movies` = US-007 (pesquisa, ordenação, paginação) | Stress de **complexidade de query** (confiança média, `AMB-F-010`). Dá um segundo módulo e permite exercitar `ApplicationModules.verify()` e eventos, que com um só módulo é trivial. |
| **C** | US-005 (atribuir elenco) | Dependência entre módulos `people`↔`movies` por evento (`@ApplicationModuleListener`). |

---

## 4. Sequência de passos

Legenda: **[H]** humano · **[S]** script/CI determinístico · **[A]** agente IA. Cada passo indica o que medir (ver secção 5).

Layout sugerido, **fora** do repo do harness (política: repos `contracts`, `backend`, `harness` separados):

```
C:\AgentsTestePOC_Santander\
  dev-harness-main\   (harness)
  poc\contracts\      (cópia de examples\contracts)
  poc\backend\        (cópia de examples\backend)
  poc\intake-in\      (US da fatia, corrigidas)
  poc\decisions.json
  poc\runs\           (métricas e artefactos por run)
```

### Fase 0: Preparação do ambiente (uma vez, não conta para custo)

1. **[H]** Fixar toolchain: Java 21 (já presente: 21.0.12), Node ≥ 20 (presente: 20.20.2), Maven via wrapper. Confirmar acesso ao repositório Maven/npm.
2. **[H]** C4 (gate em Windows) já está corrigido. Resolver C7: escrever o ADR de exceção H2 (D2). **[H]** Criar `scripts/usage.mjs` (D5).
3. **[H]** Copiar `examples\contracts` → `poc\contracts` e `examples\backend` → `poc\backend` (sem `node_modules` nem `target`); `git init` em cada um e fazer o commit-base manualmente (os agentes não fazem commit).
4. **[H]** Ligar o harness: `node dev-harness-main\scripts\setup.mjs poc\backend --stack java` e o mesmo para `poc\contracts --stack java` (gera `.github/agents/*.agent.md` e `.harness/gates.mjs`; para `contracts` só interessam analyst, architect, lead, reviewer).
5. **[H]** Preparar `poc\contracts` para o módulo `people` (C8): trocar/adicionar a execução do `openapi-generator` no `pom.xml` para `openapi/people.yaml` com package `com.example.contracts.people`; ajustar o script `mocks`.
6. **[S]** **Smoke test do pipeline com a US de exemplo** (`US-EXAMPLE`), para garantir que a infraestrutura funciona antes de gastar tokens:
   ```powershell
   cd poc\contracts; npm install; npm run lint; .\mvnw.cmd -B install
   cd ..\backend;    .\mvnw.cmd -B verify
   node ..\..\dev-harness-main\gates\run.mjs --stack java --us ..\contracts\functional\US-EXAMPLE.md
   node ..\..\dev-harness-main\scripts\next.mjs US-EXAMPLE --contracts ..\contracts
   ```
   Critério: `PASS` nos gates e driver a devolver o passo esperado. Falhas aqui são do harness/ambiente, não dos agentes.

### Fase 1: Entrada (US prontas, sem agentes)

7. **[H]** Criar `poc\intake-in\` com **cópias** de `US-006` e `US-008` e corrigir o frontmatter (C1; tabela 4.1). Registar a lista de correções (é um achado do teste, não um passo oculto).
8. **[H]** Escrever `poc\decisions.json` aprovando `US-006` e `US-008` e fechando as ambiguidades com as decisões da secção 6 (cada uma como decisão ou `ASSUMPTION: ...`).
9. **[S]** Executar o intake **só com as duas US**:
   ```powershell
   node dev-harness-main\scripts\intake.mjs `
     --specs dev-harness-main\aux-files_MovieMania-specs-USs\specs `
     --stories poc\intake-in --out poc\contracts --decisions poc\decisions.json
   ```
   Critério: `ready: 2`, `INTAKE-REPORT.md` sem `INVALID`. Depois **[H]** editar `Module:` para `people` (C3).
10. **[H]** Rever os `contracts\functional\US-006.md` e `US-008.md` gerados: "Rules" com as regras certas (`BR-010`, `BR-011`), "Decisions" preenchidas. Marcar `Contract impact: new`.

### Fase 2: Readiness e Modelo (contracts)

11. **[A] Readiness** (sessão isolada, input: as duas US): resultado `go`/`no-go` com bloqueios. *Medir.* Esperado: `go`. Qualquer `no-go` com razão válida é feedback às US; sem razão válida é defeito do agente.
12. **[A] Analyst** (em `poc\contracts`, input: US-006 e US-008 + `core/briefs/analyst.md`): produz `openapi/people.yaml`, atualiza `functional/US-006.md` e `US-008.md` (regras, estados, erros ligados a ACs; ACs reescritas para API; UI em "Fora do âmbito BE"), ADR se justificado e `architecture/modules.md`. *Medir.* Brief: "sem detalhe de implementação, sem campos inventados".
13. **[S]** Lint e diff do contrato: `npm run lint` (Spectral) e `.\mvnw.cmd -B package` (gera DTOs). Critério: sem erros.
14. **[H] Aprovação do contrato** (gate do harness): rever OpenAPI vs US vs specs (campos `Name`/`Surname` ≤ 50, datas, códigos de erro sem texto localizado, esquema de segurança por cookie conforme política). Registar defeitos do Analyst (secção 5, rubrica) e **tempo de revisão**.
15. **[H]** Publicar: `.\mvnw.cmd -B install` (DTOs para `~/.m2`), fixar `Contract version: 0.1.0` nas US e apontar o `pom.xml` do backend ao artefacto/versão. `node scripts\next.mjs US-006 --contracts poc\contracts` deve passar a indicar `implement`. **Congelar** (tag/commit): este contrato é a entrada fixa de todas as runs do Backend.

### Fase 3: Implementação BE

16. **[A] Backend** (em `poc\backend`, input: contrato 0.1.0 + US + stack skills): módulo `people`, controllers conformes com o OpenAPI, serviço/repositório, DTOs só do artefacto, tratamento de erros por código, autorização por papel, testes unitários, `@ApplicationModuleTest`, teste de conformidade com a spec e `ModularityTest`; tags `US-006/AC-xx`, `US-008/AC-xx`. *Medir (principal).*
17. **[S] Gates**: `node .harness\gates.mjs` e `node ...\gates\run.mjs --stack java --us <US>` para cada US. O agente corrige até verde; contar iterações e quem corrigiu.
18. **[A] Reviewer** (contexto novo, só leitura): veredicto PASS/PARTIAL/FAIL/BLOCKED com `core/templates/finding.md`. *Medir.*
19. **[H]** Avaliação independente (secção 5.2): correr a suite de aceitação de referência (escrita por humano ou gerada por outro processo, **não** pelo agente Backend) contra o código gerado e aplicar a rubrica.
20. **[H]** (Opcional) DoD: aprovação humana; **[A] Delivery** só se quiserem medir também esse agente. Não fazer commit/merge automático.

### Fase 4: Medição e otimização

21. **[H]** Preencher o registo de métricas da run (secção 5.3) e guardar artefactos em `poc\runs\R<n>-<data>\`.
22. **[H]** Repetir com **uma variável alterada de cada vez** (secção 6) a partir do **mesmo commit-base e contrato congelado**, N = 3 repetições por variante para ver variância.
23. **[H]** Comparar variantes e decidir que mudanças voltam ao harness (`core/briefs`, `stacks/java/skills`, `gates`).

### 4.1 Correções do frontmatter na cópia das US (C1)

| US | Campo | Valor no original | Valor corrigido (PROPOSTA) | Racional |
|---|---|---|---|---|
| US-006 | `capabilities` | `CAP-006` | `CAP-007` | "Browse people" |
| US-006 | `business_rules` | `BR-019` | `[]` | `BR-019` é ordenação de filmes; as specs não têm regra para a visibilidade de "Add Person" |
| US-006 | `scenarios` | `SC-013` | `SC-016` | "Read people" |
| US-006 | `ambiguities` | `AMB-F-005` | `AMB-F-011, AMB-F-003` | Ordenação da query de pessoas; fronteira de permissões |
| US-008 | `capabilities` | `CAP-007` | `CAP-008` | "Maintain person details" |
| US-008 | `business_rules` | `BR-010, BR-011` | (sem alteração) | Corretos: datas de nascimento/morte |
| US-008 | `scenarios` | `SC-014, SC-015, SC-016` | `SC-017, SC-018, SC-019` | Save person, birth today, birth after death |
| US-008 | `ambiguities` | `AMB-F-005, AMB-F-007` | `AMB-F-003, AMB-F-006, AMB-F-012` | Permissões, onde se aplica a validação, semântica de datas |

---

## 5. O que medir

### 5.1 Velocidade

| Métrica | Como |
|---|---|
| Tempo de relógio por agente (Readiness, Analyst, Backend, Reviewer) | início/fim da sessão de cada agente |
| Tempo de espera humana (aprovação, decisões) | cronómetro à parte; **não** misturar com o tempo do agente |
| Nº de iterações até gates verdes | contagem de execuções de `mvn verify` |
| Tempo total até "ready for review" | soma dos tempos de agente + gates |

### 5.2 Qualidade

| Métrica | Como |
|---|---|
| Gates determinísticos | `mvn verify` (testes + Modulith verify), `ac-coverage`, Spectral no contrato: PASS/FAIL e à primeira tentativa? |
| Cobertura de ACs real | por AC qualificada (`US-006/AC-01`): existe teste, e o teste exercita o comportamento (não só cita o id) |
| **Suite de aceitação independente** | testes escritos fora do agente Backend a partir das ACs; % a passar. É a métrica mais robusta, pois evita o agente avaliar o seu próprio trabalho |
| Conformidade com o contrato | resposta real validada contra OpenAPI; desvios de campos/códigos |
| Rubrica de defeitos (revisão humana) | contar e classificar: campos inventados, regra em falta, regra errada, DTO escrito à mão, violação de módulo, texto localizado no BE, segredo, teste que não afirma nada, `@Disabled`/skip. Severidade A/B/C |
| Fidelidade a `ASSUMPTION`/decisões | o código implementa exatamente as decisões da secção 6 |
| Veredicto do Reviewer vs rubrica humana | o Reviewer apanhou os defeitos que o humano encontrou? (falsos positivos/negativos) |
| Retrabalho humano | linhas/ficheiros que o humano teve de alterar até aceitar |

### 5.3 Custo

| Métrica | Como |
|---|---|
| Tokens de entrada/saída e nº de chamadas por agente | relatório de utilização da sessão da ferramenta (confirmar o comando na vossa versão do Copilot CLI) ou logs da sessão |
| Multiplicador/modelo usado | registar o modelo por agente (varia o custo) |
| Tamanho do contexto fornecido | nº de ficheiros e tamanho do que o agente leu (evitar os inventários de MB) |
| Custo por AC entregue e por defeito encontrado | custo total ÷ ACs com teste verde / defeitos |

Registo por run (sugestão, ficheiro `poc\runs\R<n>\metrics.md` ou CSV):

| Run | Variante | Agente | Modelo | Tempo (min) | Tokens in/out | Iterações | Gates 1.ª tentativa | ACs com teste | Aceitação indep. (%) | Defeitos A/B/C | Retrabalho humano |
|---|---|---|---|---|---|---|---|---|---|---|---|

---

## 6. Otimização e decisões de entrada

### 6.1 Plano de experiências (uma variável de cada vez)

| Run | Variante | Hipótese |
|---|---|---|
| R1 | **Baseline**: briefs e skills atuais | Ponto de partida |
| R2 | Brief do Backend mais explícito (ordem de trabalho, checklist de tags/erros) | Menos iterações e menos defeitos |
| R3 | Skills Java mais prescritivas (esqueleto de teste de conformidade, padrão de erros) | Menos retrabalho em testes |
| R4 | Modelo mais barato/rápido no Backend | Custo↓, qualidade? |
| R5 | Contexto reduzido (só US + OpenAPI, sem specs) vs contexto completo | Custo↓ sem perda? |
| R6 | Gate de revisão extra (ex.: ac-coverage qualificado por US) | Menos falsos verdes |

Parar quando a variação entre repetições do mesmo variante for maior que a diferença entre variantes. Critérios de aceitação das metas (ex.: aceitação independente ≥ 90 %, 0 defeitos A, gates verdes em ≤ 2 iterações) são `PROPOSTA` e devem ser fixados por vós antes da R1.

### 6.2 Decisões propostas para fechar as ambiguidades (para `decisions.json`)

Cada uma é uma `ASSUMPTION` para o POC, a confirmar por humano. Preservar o comportamento observado, mas **aplicado no servidor** (as specs mostram que a validação original estava só no cliente).

| Ambiguidade | Decisão proposta |
|---|---|
| `AMB-F-003` permissões | Leitura: utilizador autenticado com papel `Registered` **ou** `OSMDbAdmin`. Escrita (criar/atualizar pessoa): só `OSMDbAdmin`. Sem herança implícita de papéis. Erros: 401 sem sessão, 403 sem papel. |
| `AMB-F-006` onde validar | Invariantes de datas e campos obrigatórios aplicados no BE. |
| `AMB-F-012` datas | `Name`/`Surname` obrigatórios, ≤ 50; `DateOfBirth` obrigatória, **rejeitar data de hoje ou futura** (preserva o observado); `DateOfDeath` opcional, `null` = desconhecida (sem sentinela 1900-01-01); rejeitar nascimento posterior à morte, igualdade permitida; datas só com dia (ISO-8601). |
| `AMB-F-011` ordenação | Ordenar por apelido, nome, id (a origem não define ordem; precisamos de determinismo). Sem paginação (a origem não tem). |
| Questões locais US-006-Q1/Q2, US-008-Q1 | Lista vazia = `200` com `[]`; id inexistente = `404`; pessoas duplicadas permitidas; falhas devolvem **código de erro**, nunca texto localizado (política i18n). |

---

## 7. Decisões tomadas antes da Fase 0

| # | Decisão | Escolha | Estado / consequência |
|---|---|---|---|
| D1 | Gate Maven em Windows (C4) | Corrigir `gates/run.mjs` | **Feito.** `gates/lib.mjs` tem `mavenWrapper()` (`mvnw.cmd` em Windows, `./mvnw` nos outros); teste em `gates/test/gates.test.mjs`. Os comandos manuais da Fase 0 usam `.\mvnw.cmd`. |
| D2 | Persistência no POC (C7) | H2 em modo PostgreSQL + ADR de exceção | **A fazer** na Fase 0: escrever o ADR (exceção à regra "sem H2" da skill `java-testing-boot4`, só para o POC, sem Docker) e ajustar a skill/instrução do Backend para não haver ordens contraditórias. Igual em todas as runs. |
| D3 | Autenticação na fatia (C9) | Papéis simulados em testes; BFF/OIDC fora do âmbito | O login real não é testado; fica registado no ADR. A política BFF mantém-se para o projeto real. |
| D4 | Ferramenta dos agentes | Copilot CLI (no VS Code) | Agentes gerados pelo `setup.mjs`. Uma sessão por agente e por run. Guardar a versão do Copilot em cada run. |
| D5 | Medição de tokens/custo | Script que lê o `events.jsonl` da sessão | **A fazer:** script `scripts/usage.mjs` (Node, sem dependências, com teste) que lê `~/.copilot/session-state/<id>/events.jsonl` e imprime modelo, chamadas, tokens, custo e duração. O formato é interno e pode mudar. |
| D6 | Fatia inicial | Só `people`; `movies` depois (Run B) | Run B só depois da baseline e de 1–2 otimizações. |

As `ASSUMPTION` da secção 6.2 foram **aprovadas** pelo responsável do POC.

---

## 8. Checklist de arranque

- [x] D1–D6 decididas (D1 feito; D2 ADR e D5 script por fazer)
- [ ] ADR de exceção H2 escrito e skill/instrução do Backend ajustada (D2)
- [ ] `scripts/usage.mjs` criado e testado (D5)
- [ ] `poc\contracts` e `poc\backend` criados, com commit-base e `setup.mjs` executado
- [ ] Smoke test com `US-EXAMPLE` verde
- [ ] US-006/US-008 corrigidas, `decisions.json` escrito, intake com `ready: 2`
- [ ] Rubrica de defeitos e suite de aceitação independente prontas **antes** da R1
- [ ] Metas de qualidade/custo/tempo fixadas
- [ ] Contrato 0.1.0 aprovado e congelado
