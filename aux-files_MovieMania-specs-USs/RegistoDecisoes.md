# Registo de decisões do POC de geração de código BE

Âmbito: teste de geração de código backend (Java) a partir das specs e US de exemplo, na fatia `people` (US-006 + US-008). Plano geral em [Passos_TesteGerarCodigo.md](Passos_TesteGerarCodigo.md). Alterações feitas ao harness original em [AlteracoesAgentes.md](AlteracoesAgentes.md).

Última atualização: 2026-12-03.

Estados: **Aprovada** (decidida pelo responsável do POC) · **Feita** (já aplicada) · **Por fazer** · **Proposta** (sugerida, ainda por confirmar) · **Em aberto**.

Regra da política do harness: uma `ASSUMPTION` é uma decisão provisória para o POC, não aprova comportamento de negócio para o projeto real.

---

## 1. Decisões de ambiente e processo (D1–D6)

| # | Decisão necessária | Proposta | Decisão tomada | Estado | Limitações / riscos | Sugestões |
|---|---|---|---|---|---|---|
| D1 | O gate `gates/run.mjs` chama `./mvnw`, que falha em Windows (`'.' is not recognized`). | Corrigir o gate para usar `mvnw.cmd` em Windows, com teste. | Corrigir o gate. | **Feita** | Só foi verificado o `mvnw.cmd -v` e os testes unitários do gate. O `mvnw.cmd -B verify` completo ainda não correu (precisa do contrato publicado e de rede). | Validar no smoke test da Fase 0 com `US-EXAMPLE`. No `README` do harness e dos exemplos os comandos continuam com `./mvnw`: usar `.\mvnw.cmd` em Windows. |
| D2 | Que base de dados usar nos testes. A skill `java-testing-boot4` exige Testcontainers e proíbe H2, mas o PC não tem Docker. | Docker + Testcontainers se possível; senão H2 com ADR de exceção. | **H2 em modo PostgreSQL + ADR de exceção.** | **Feita** (ADR `0001` em `poc\contracts`; skill ajustada, ver A2) | H2 não se comporta exatamente como PostgreSQL (tipos, SQL específico). A qualidade medida em persistência é menos realista. A skill tem agora uma exceção condicional (só com ADR aceite). | Escrever o ADR na Fase 0, antes da R1. Usar a mesma configuração em todas as runs. Se Docker passar a estar disponível, repetir a baseline com Testcontainers e comparar. |
| D3 | Como tratar autenticação (a política pede BFF OAuth2; não há servidor de identidade). | Papéis simulados em testes; BFF/OIDC fora do âmbito. | **Papéis simulados em testes; BFF/OIDC fora do âmbito.** | **Aprovada** | O fluxo de login não é testado. `AMB-F-001` (identidade externa) fica em aberto. Os nomes reais dos papéis e a sua relação (admin inclui registado?) são desconhecidos (`AMB-F-003`). | Exclusão registada no ADR `0002` (papéis Registered/OSMDbAdmin marcados como ASSUMPTION). Declarar o esquema de segurança por cookie no OpenAPI, como pede a política, mesmo sem implementar o login. |
| D4 | Ferramenta para executar os agentes. | Copilot CLI. | **Copilot CLI (usado no VS Code).** | **Aprovada** | O Devin continua não validado (`docs/PILOT.md`). Mudar de ferramenta a meio mistura o efeito da ferramenta com o do agente. | Uma ferramenta por experiência. Guardar a versão do Copilot em cada run. Comparar com o Devin só numa experiência separada, depois da baseline. |
| D5 | Como medir tokens e custo. | Script que lê o `events.jsonl` da sessão. | **Script que lê o `events.jsonl`.** | **Feita** (`scripts/usage.mjs`, ver A3) | O `events.jsonl` tem formato interno da ferramenta e pode mudar. Só mede o que passa pela sessão. Inclui o uso de subagentes; a medição é por tarefa (`--since/--until`), não por agente. O custo vem em nanoAIU (unidade da ferramenta). | Uma sessão por agente e por run, para atribuir custo a cada agente. Se o formato mudar, ajustar o script e registar a versão do Copilot. |
| D6 | Que fatia gerar primeiro. | Só `people`; `movies` depois. | **Só `people` primeiro; `movies` depois (Run B).** | **Aprovada** | Com um só módulo, `ApplicationModules.verify()` e os eventos entre módulos quase não são exercitados. | Run B (`movies`, US-007) só depois da baseline e de 1–2 otimizações. Run C (US-005) para eventos entre módulos. |

---

## 2. Ambiguidades da fatia e decisões funcionais

Princípio aprovado: preservar o comportamento observado na origem, mas **aplicado no servidor** (nas specs, a validação original estava só no cliente: `AMB-F-006`).

| Ambiguidade | O que está em aberto | Proposta | Decisão tomada | Estado | Limitações / riscos |
|---|---|---|---|---|---|
| `AMB-F-003` permissões | O cliente exige `Registered`, o servidor aceita `Registered` ou `OSMDbAdmin`; não se sabe se admin inclui registado. | Leitura: `Registered` ou `OSMDbAdmin`. Escrita: só `OSMDbAdmin`. Sem herança implícita. 401 sem sessão, 403 sem papel. | **Aprovada como `ASSUMPTION`.** | **Aprovada** | Os papéis são simulados (D3). A origem não prova que as escritas de pessoa exigem admin no servidor (a ação central apenas delega na persistência). |
| `AMB-F-006` onde validar | A validação de datas e campos estava só no cliente. | Aplicar invariantes e obrigatoriedades no BE. | **Aprovada como `ASSUMPTION`.** | **Aprovada** | É uma decisão de alvo, não comportamento original. |
| `AMB-F-012` datas | Nascimento hoje é rejeitado embora a mensagem fale só de "futuro"; morte `1900-01-01` é sentinela. | `Name` e `Surname` obrigatórios, ≤ 50 caracteres. `DateOfBirth` obrigatória e rejeitar hoje ou futuro. `DateOfDeath` opcional, `null` = desconhecida, sem sentinela. Rejeitar nascimento posterior à morte, igualdade permitida. Datas só com dia (ISO-8601). | **Aprovada como `ASSUMPTION`.** | **Aprovada** | Os dados migrados da origem com `1900-01-01` precisam de tratamento próprio (fora desta fatia). A origem usa DateTime; passamos a data sem hora. |
| `AMB-F-011` ordenação | A query de pessoas não tem ordem explícita. | Ordenar por apelido, nome, id. Sem paginação. | **Aprovada como `ASSUMPTION`.** | **Aprovada** | A ordem é invenção nossa (necessária para testes determinísticos). Sem paginação, listas grandes não escalam. |
| US-006-Q1/Q2, US-008-Q1 (questões locais) | Lista vazia, id inexistente, duplicados, falhas, formato de data. | Lista vazia = `200` com `[]`. Id inexistente = `404`. Duplicados permitidos. Erros devolvem **código**, nunca texto localizado (política i18n). | **Aprovada como `ASSUMPTION`.** | **Aprovada** | Duplicados permitidos pode estar errado para o negócio real. |

---

## 3. Decisões sobre as entradas (specs e US)

| # | Questão | Proposta | Estado | Limitações | Sugestões |
|---|---|---|---|---|---|
| E1 | As referências das US às specs estão desfasadas (`CAP`, `BR`, `SC`, `AMB`). O `intake` só valida a existência dos IDs, por isso passa e copia regras erradas. | Corrigir o frontmatter **numa cópia** das US da fatia (tabela 4.1 do plano). Não alterar os originais. | **Aprovada e feita** (cópias em `poc\intake-in`; intake com `ready: 2`) | Os IDs corretos foram inferidos por comparação das descrições. Quem mantém o gerador das US deve confirmar. O corpo das US mantém referências antigas na secção "Open questions" (ver E6). | Corrigir na origem do gerador. Acrescentar ao `intake` uma verificação semântica (por exemplo, o título da capability citada) ou, no mínimo, avisar quando os `scenarios` não correspondem. |
| E2 | O `intake` atribui um módulo por ecrã (`mainflow-person`, `mainflow-persondetails`). | Editar `Module:` para `people` nas duas US depois do intake. | **Feita** (`poc\contracts\functional\US-006.md` e `US-008.md`) | Passo manual, fácil de esquecer. | Permitir um mapa de módulos em `decisions.json`. |
| E6 | O `intake` copia a secção "Open questions" do corpo das US sem a corrigir: continua a citar `AMB-F-005` (US-006) e `AMB-F-005/007` (US-008), que nas specs são outros assuntos. Também deixa as ACs de UI misturadas (E3). | Não alterar à mão: deixar o Readiness e o Analyst lidarem com isto e registar o resultado. | **Proposta** | Pode induzir o Analyst em erro; é ruído real do pipeline. | Se o Analyst for enganado, corrigir o `intake` para regenerar essa secção a partir das decisões. |
| E3 | As ACs misturam backend e UI; o gate `ac-coverage` exige teste para todas as ACs do ficheiro. | O Analyst reescreve para ACs de API e move a UI para "Fora do âmbito BE" **sem ids `AC-nn`**. | **Proposta** | Depende do Analyst fazer isto bem: é parte do que se mede. | Se falhar de forma consistente, tratar no brief ou na ferramenta de intake. |
| E4 | Specs e US têm snapshots diferentes e os links das US não resolvem neste layout. | Usar as specs (mais recentes) como fonte de verdade e registar como limitação. | **Proposta** | As evidências das US não são navegáveis. | Reexportar US e specs do mesmo snapshot. |
| E5 | Os inventários (até 31 MB) são inutilizáveis como contexto. | Os agentes só recebem as US e os excertos das specs gerados pelo `intake`. | **Proposta** | Se faltar informação, o agente não a encontra sozinho. | Medir (R5) se contexto reduzido perde qualidade. |

---

## 4. Decisões de medição (por confirmar)

| # | Questão | Proposta | Estado | Limitações |
|---|---|---|---|---|
| M1 | Metas de qualidade, custo e tempo. | Fixar antes da R1. | **Aprovada** (2026-12-03): gates verdes (`verify` + `ac-coverage`); aceitação independente ≥ 90 %; 0 defeitos de severidade A; gates verdes em ≤ 2 iterações; custo: a R1 define a referência e a partir da R2 o objetivo é reduzir ≥ 20 % de tokens ou tempo sem baixar a qualidade. | Valores iniciais; rever depois da R1, mas só antes de começar a R2 (não mudar metas a meio das comparações). |
| M2 | Suite de aceitação independente e rubrica de defeitos. | Gerada por um agente independente do Backend, revista por amostragem pelo responsável, e **congelada** antes da R1. | **Aprovada** (forma 1) | IA a avaliar IA: a revisão humana por amostragem é o contrapeso. Os testes HTTP dependem dos caminhos do OpenAPI, por isso só podem ser escritos **depois** de o contrato ser aprovado e congelado (passo 15) e **antes** do Backend (passo 16). A rubrica de defeitos ainda por escrever. |
| M3 | Repetições por variante. | N = 3 a partir do mesmo commit-base e do contrato congelado. | **Proposta** | Triplica o custo; com N pequeno a variância ainda pode esconder diferenças. |
| M4 | Onde registar as métricas. | Ficheiro por run em `poc\runs\R<n>\metrics.md` (ou CSV); `run-record.json` não tem campos de custo/tempo. | **Proposta** | O template do harness não foi alterado. |

---

## 5. Limitações gerais do teste

- As US e as specs são rascunhos `pending_human_review`; nada foi validado em runtime nem contra a aplicação original.
- A fatia usa um só módulo, uma só entidade e papéis simulados: não representa a complexidade total do projeto.
- O gate `ac-coverage` não distingue `AC-01` de US diferentes (comparação feita por texto); a cobertura real tem de ser verificada pelo Reviewer e na rubrica.
- O template de `contracts` só traz o módulo `example`; para `people` é preciso alterar `pom.xml` e o script `mocks` (passo humano da Fase 0).
- Os agentes são não determinísticos: uma só execução por variante não permite conclusões.
- Os resultados dependem do modelo e da versão do Copilot; registar ambos.

## 6. Ambiguidades fora da fatia (continuam em aberto)

Não decididas nem necessárias para `people`: `AMB-F-001` (identidade e logout), `AMB-F-002` (OTP e ativação), `AMB-F-004` e `AMB-F-005` (validação de registo e regex de password), `AMB-F-007` (ratings), `AMB-F-008` (importações iniciais e géneros), `AMB-F-009` (recuperação de password), `AMB-F-010` (pesquisa de filmes), `AMB-F-013` (elenco/equipa), `AMB-F-014` (email) e as `AMB-DEP-001..013`. Devem ser decididas quando se avançar para as Runs B/C.

## 7. Fase 0: estado (2026-12-03)

| Passo | Estado |
|---|---|
| `poc\contracts` e `poc\backend` criados (c?pia dos exemplos), `git init`, harness ligado com `setup.mjs` | Feito. Commit-base feito (`contracts` `fd97a43`, `backend` `ddaa9a3`; o de `contracts` inclui os ADRs). |
| Smoke test com `US-EXAMPLE`: lint, `mvnw.cmd install`, `mvnw.cmd verify` (8 testes), gate Java, driver (`implement`, 0.1.0) | **PASS** |
| `npm run generate:ts` | FALHA no Windows (`npx` sem shell); s? frontend; ver A4 em [AlteracoesAgentes.md](AlteracoesAgentes.md) |
| ADRs `0001` (H2) e `0002` (pap?is simulados) | Feitos pelo agente Architect, em `poc\contracts\architecture\adr` |
| Prepara??o do `pom.xml` para `people` (C8) | **Adiada**: a execu??o do generator exige `openapi/people.yaml`, que o Analyst produz na Fase 2. Fazer antes de publicar o contrato (passo 15). |

Trabalho da Fase 0 delegado: `usage.mjs` (general-purpose), smoke test (task), ADRs (Architect).

## 8. Fase 1: estado (2026-12-03)

| Passo | Estado |
|---|---|
| US-006 e US-008 corrigidas (cópia em `poc\intake-in`), `poc\decisions.json` escrito (ASSUMPTION aprovadas) | Feito |
| Intake: `ready: 2`; `Module: people` nas duas US | Feito |
| Driver (`next.mjs`) para US-006 e US-008 | `model` / Analyst (o contrato ainda não existe) |

## 9. Fase 2: Readiness (2026-12-03, agente Readiness, só leitura)

Resultado: **no-go** para US-006 e US-008. Triagem do Lead sobre os bloqueios:

| Bloqueio do Readiness | Avaliação | Origem |
|---|---|---|
| B-C1 sem aprovação registada na US | **Válido.** A aprovação está em `decisions.json`, mas o intake não a escreve na US (só `Readiness: ready`). | Defeito do intake |
| B-C2 dependências não listadas (US-006 usa US-008) | **Válido.** O template de US não tem campo de dependências. | Template/intake |
| B-C3 Design System não sinalizado | **Válido pelo brief**; irrelevante para BE (n/a). | Template/intake |
| B-C4 autorização (401/403) sem AC | **Parcialmente válido.** Está no ADR-0002 e na `ASSUMPTION`; o Analyst deve acrescentar ACs. | Trabalho do Analyst |
| B-C5 sem contrato HTTP / ACs de ecrã, não de API | **Esperado.** É o que o passo Model resolve; mas o brief do Readiness não o distingue, o que cria um impasse (Readiness exige ACs testáveis em BE, e quem as reescreve é o Analyst, que só corre após `go`). | Lacuna do harness |
| US-006 AC-02/03 "representação de data nula" vs `AMB-F-012` (null = desconhecida) | **Válido e útil**: incoerência real. | US |
| US-008 BR-011/AC-05 citam a sentinela 1900-01-01; `AMB-F-012` diz sem sentinela | **Válido e útil**: contradição real. | US/specs |
| "Hoje" sem fuso horário/relógio definido (BR-010/AC-04) | **Válido e útil**: ambiguidade nova. | US |
| Mensagens em inglês nas ACs vs política (códigos, não texto) | **Válido.** | US |
| AC-06 diz "Updated" também na criação; sem AC de criar vs atualizar, nem Name/Surname ≤ 50 | **Válido.** | US |
| `AMB-F-005`/`AMB-F-007` "em aberto" | **Falso positivo causado por E6**: o agente tratou as referências antigas como ambiguidades reais, não detetou o desfasamento. | Intake (E6) |
### Decisão do responsável sobre o no-go (2026-12-03)

Aprovado com condições (override registado): metadados acrescentados às US (aprovação, dependências, Design System n/a) e três novas `ASSUMPTION`: **A-1** "hoje" = data do servidor em UTC via `Clock` injetável; **A-2** a sentinela 1900-01-01 de `BR-011`/`AC-05` não se aplica (compara-se nascimento com morte só quando existe morte); **A-3** data de morte desconhecida = `null` na resposta. O Analyst reescreve as ACs ao nível da API.

### Resultado da modelação (agente Analyst) e 2.º Readiness

- Analyst (1.ª passagem): `openapi/people.yaml` 0.1.0 (4 operações: `GET/POST /people`, `GET/PUT /people/{id}`), 9 ACs de API na US-006 e 18 na US-008, UI em "Out of backend scope" sem ids `AC-nn`, `modules.md` atualizado. Lint Spectral: 0 erros.
- 2.º Readiness: **US-006 go; US-008 no-go**, com 1 bloqueio real (AC-13 vs AC-18: tipo JSON errado em campos de data) e vários detalhes não bloqueantes (nulos no schema, ordenação só nas "open questions", ordem de `fieldErrors`, contagem de caracteres, id fora de int64, rastreabilidade do cabeçalho).
- Analyst (correção): 8 alterações, sem renumerar ACs; passa a haver 19 ACs na US-008 (novo AC-19: id malformado). Lint: 0 erros.
- Novas `ASSUMPTION` do Analyst (a confirmar): PUT substitui por completo; criação devolve 201 + `Location`; ordem de verificação 401, 403, 400, 404; ordenação por code point; um erro por campo; tipo JSON errado = `MALFORMED_REQUEST` e data inválida = `VALIDATION_FAILED/INVALID_FORMAT`; limite de 50 conta code points; CSRF e nome do cookie fora do âmbito do POC; atualizações concorrentes: última escrita ganha.

Achados para o harness:
- **Impasse Readiness/Analyst:** o Readiness exige ACs testáveis em BE mas o Analyst, que as reescreve, só corre após `go`. Resolvido com override humano. Sugestão: o brief do Readiness distinguir "pronto para modelar" de "pronto para implementar".
- **E6 confirmado:** o Readiness tratou as referências antigas `AMB-F-005/007` como ambiguidades reais.
- **Valor do ciclo Readiness→Analyst→Readiness:** o 2.º Readiness apanhou uma contradição real entre duas ACs e vários detalhes que o Analyst deixou implícitos.

Medição (sessão do Lead, 12:50–12:59 UTC, inclui os 4 subagentes e as chamadas do Lead; `scripts/usage.mjs --since`): 41 chamadas, `claude-sonnet-5.5`, 9,2 min, tokens in 3,23 M (quase tudo cache) / out 63,5 k, 135,8 AIU. Não separa agente a agente (decidido: medir por tarefa).
### Aprovação do contrato e congelamento (2026-12-03)

- Contrato `people` **0.1.0 aprovado** pelo responsável (com as `ASSUMPTION` do Analyst). `poc\contracts`: commit `4c756d6`, tag `v0.1.0`. DTOs gerados e publicados em `~/.m2` (`mvnw.cmd -B install`). O driver passa a indicar `implement` / 0.1.0 nas duas US.
- Suite de aceitação independente (M2): `poc\acceptance` (repo próprio, tag `acceptance-v1`), escrita por um agente general-purpose sem acesso ao backend: **28/28 ACs** (US-006 9, US-008 19) com tag `US-0nn/AC-nn`, 83 métodos de teste (259 execuções, parametrizados). Compila e passa contra um fake descartável do contrato; **ainda não correu contra o backend real**. Mapa em `poc\acceptance\AC-MAP.md`. Rubrica de defeitos: [RubricaDefeitos.md](RubricaDefeitos.md).
- Requisitos que a suite impõe ao backend: `spring-boot-starter-security` (compile) e `spring-boot-starter-security-test` (test); `Clock` lido no momento do pedido; base H2 nova por contexto (não usar URL fixa com `DB_CLOSE_DELAY=-1`); corpos 401/403 da aplicação; `Location` relativo `/people/{id}`.
- Revisão humana por amostragem da suite (M2): **por fazer** (ver `AC-MAP.md`).

### Achados desta etapa

- **Template de `contracts`:** o gerador de DTOs usa `@DateTimeFormat` (spring-context) para datas e o `pom.xml` do template não o inclui; foi acrescentado em `poc\contracts\pom.xml` (cópia do POC, original não alterado). O template só serve para o módulo `example` (C8, resolvido na cópia com uma 2.ª execução `people`).
- **Driver vs Analyst:** o Analyst escreveu texto livre na linha `Contract version`, e o driver (`decide`) só aceita `x.y.z`: o passo ficava preso em `model`. Corrigido à mão (campo `Contract operations` à parte). Sugestão: o brief do Analyst indicar que o campo é lido por máquina, ou o driver tolerar texto a seguir à versão.
- **Armadilha de `@Size(max = 50)`:** o DTO gerado usa `@Size`, que conta unidades UTF-16 e não code points (contrato, AC-12). O Backend tem de o tratar; a suite tem teste com carácter fora do plano básico. Bom indicador de qualidade na R1.
- **Surefire:** `-Dtest='pacote.*'` não corre testes com Surefire 3.5.5; usar `pacote.**` ou `*AcceptanceTest`.
- **A suite exige Spring Security no backend**, que o `pom.xml` do exemplo não tem: o agente Backend tem de o acrescentar (decorre do ADR-0002).
## 10. Fase 3: R1 baseline (2026-12-03)

Suite de aceitação aprovada pelo responsável. R1 executada com o agente `Backend` e o `Reviewer`, ambos em **contexto novo (subagentes)**. Motivo: esta sessão já continha os resumos da suite de aceitação, o que enviesaria a baseline. Prompt reproduzível em `poc\runs\R1-baseline\prompt.md`. Detalhe em [R1_Metricas.md](R1_Metricas.md).

| Métrica | Resultado | Meta M1 |
|---|---|---|
| Gates (`verify`, `ac-coverage`) | Verdes (132 testes) | cumprida |
| Iterações até verde | 3 | ≤ 2: **não cumprida** |
| Suite independente (oficial) | 238/259 = 91,9 % | ≥ 90 %: cumprida |
| Suite independente (isolamento de BD corrigido) | 259/259 | |
| Defeitos A / B / C | 0 / 5 / 3 | 0 A: cumprida |
| Reviewer | PARTIAL | |
| Custo e tempo (Backend + Reviewer) | 57 chamadas, 262,7 AIU, 13,3 min | referência para R2+ |

Conclusão: o código cumpre o contrato (sem falhas de lógica). A única causa das 21 falhas oficiais é a configuração de teste (H2 de nome fixo). Principais melhorias candidatas: skill de testes (isolamento H2, datas e fuso), brief do Backend (run-record, negação por omissão), `ac-coverage` por US, contrato (`Error.fieldErrors`), `setup.mjs` em Windows (A5).

## 11. Estrutura do Git (2026-12-03, decisão do responsável)

Decisão: `dev-harness-main` continua um repositório independente (remoto `MorMatos-NTT/Agents-teste-POC-Santander`) e `poc` passa a ser **um único repositório novo**, também independente, para se poder trabalhar em ambos e fazer `push` de cada um para o seu remoto. `C:\AgentsTestePOC_Santander` não é repositório. Alternativas descartadas: repositório-pai com submódulos, monorepo único (ver conversa).

- **O que mudou:** `poc\contracts`, `poc\backend` e `poc\acceptance` deixaram de ter Git próprio e são pastas do repo `poc`, juntamente com `runs\`, `intake-in\` e `decisions.json`. Isto **desvia-se da política do harness** (repos `contracts` e `backend` separados) e é só para o POC; os repos reais continuam separados.
- **Histórico preservado:** cada repo antigo foi ligado por um commit de merge (`git log --graph`); as tags antigas ficam com prefixo: `contracts/v0.1.0`, `acceptance/acceptance-v1`, `backend/r1-output`. Tag `poc-import` marca a importação. A branch `backend/r1-baseline` ficou como ramo remoto local.
- **Cópias de segurança** (fora de qualquer repo): `C:\AgentsTestePOC_Santander\_backup-git\*.bundle` e `*.git` (os `.git` originais). Podem apagar-se quando estiveres satisfeito.
- **Remoto de `poc`:** ainda **não existe**. Quando criares o repositório no GitHub: `git -C C:\AgentsTestePOC_Santander\poc remote add origin <url>` e depois `git push -u origin main --follow-tags`. Não faço `push` sem autorização expressa.
- **Repor o backend para a base antes de cada run (R2+):** o commit-base `ddaa9a3` está no histórico, mas sem o prefixo `backend\`. Procedimento: apagar `poc\backend\src` e `poc\backend\pom.xml` alterados e extrair a base com `git archive --format=zip -o %TEMP%\base.zip ddaa9a3` + `Expand-Archive` para `poc\backend` (validado; não usar o pipe `| tar` no PowerShell, corrompe o ficheiro). Em alternativa, `git checkout poc-import -- backend` repõe o resultado da R1 (não a base).
- **Pasta `build` em `C:\AgentsTestePOC_Santander`:** mantida a pedido (resíduo do Spring Modulith, fora de qualquer repo).
### Coordenadas Maven e erros de imports no VS Code (2026-12-04)

- **Causa:** `poc\backend` e `poc\contracts` eram cópias de `dev-harness-main\examples\*` com o mesmo `groupId:artifactId`. Com o workspace em `C:\AgentsTestePOC_Santander`, o Java Language Server importou os de `examples\` e recusou os do `poc` ("a project with the same name already exists"), ficando sem o `contracts-dto` no classpath.
- **Correção (opção A):** artefactos renomeados em `poc`: `com.example:poc-backend`, `com.example.contracts:poc-contracts-dto`, `com.example:poc-acceptance`. Pacotes Java, contrato e testes inalterados. Commit em `poc`. O `contracts` foi republicado em `~/.m2`.
- **Efeitos:** (1) o artefacto do contrato passa a chamar-se `poc-contracts-dto`; as runs seguintes partem deste estado e o prompt de `runs\R1-baseline\prompt.md` refere o nome antigo (a R1 correu com ele); (2) o preflight do gate Java (`gates/run.mjs`) procura `contracts-dto` exato e passa a não verificar o `.jar` (só ignora a verificação, não falha); (3) `mvnw.cmd verify` a partir de `poc\` corre também a suite de aceitação e falha com as 21 falhas da R1: é esperado.
- **Abordagens que não resultaram:** `pom.xml` do `acceptance`, agregador com `contracts` como módulo e `build-helper` no `contracts` (revertido); eram tentativas sobre a causa errada.
## 12. Repetição da baseline: R1b (decisões de 2026-12-04)

- **A5 corrigido** (opção 1): o gate oficial `node .harness\gates.mjs` funciona em Windows (ver [AlteracoesAgentes.md](AlteracoesAgentes.md)).
- **N=3** repetições da baseline (aprovado) para medir a variância.
- **Defeitos B da R1: opção A**, manter tudo como está. Não se corrige código, contrato nem suite; as melhorias candidatas (R2 e R3, opção C) só se testam depois da baseline. Opção D (contrato 0.1.1 ou `acceptance-v2`) fica como melhoria futura.
- **Ponto de partida das repetições:** tag `base-r1b` em `poc` (commit `3abe7a0`): esqueleto do exemplo em `poc\backend` com os nomes `poc-backend` e `poc-contracts-dto` e o launcher de gates corrigido. O resultado da R1 continua nas tags `backend/r1-output` e `poc-import`.
- **Diferenças face à R1** (a registar nos resultados da R1b): (1) gate oficial a funcionar; (2) nomes dos artefactos `poc-*` (o prompt está em `poc\runs\R1b\prompt.md`); (3) a regra de gate do harness que verifica o `.jar` do contrato deixa de se aplicar (procura o nome antigo); (4) o Backend não tem o resíduo `target` nem estado anterior. O resto (contrato `v0.1.0`, suite `acceptance-v1`, ADRs, briefs e skills) é igual.
- **Procedimento de cada repetição** (`poc\tools\reset-backend.ps1`, testado): (a) repor o backend (`.\tools\reset-backend.ps1`, não faz commit); (b) registar hora de início; (c) lançar o agente `Backend` em contexto novo com `runs\R1b\prompt.md`; (d) registar o fim, medir com `usage.mjs --since/--until`; (e) correr os gates, a suite `acceptance-v1` (copiando-a ou com `poc\acceptance`) e o Reviewer; (f) **commit do resultado e tag `r1b-<n>-output`**; só depois repor para a repetição seguinte.
- **Lembretes:** fixar manualmente o agente Backend e o modelo em cada run (o responsável); registar a versão do Copilot (a R1 não a registou).
### Fim da medição de tokens e tempo (2026-12-04)

Decisão do responsável: deixar de medir tokens, custo e tempo. O objetivo passa a ser **gerar e testar**. Mantêm-se os gates, a suite de aceitação, o Reviewer e a rubrica de defeitos. `scripts/usage.mjs` (A3) fica no harness sem uso. As metas de custo e velocidade de M1 (iterações até verde ≤ 2 mantém-se como indicador de qualidade; objetivo de reduzir 20 % de tokens ou tempo) ficam **sem efeito**.

### R1b-1 (2026-12-04)

Resultados em [R1b-1_Resultados.md](R1b-1_Resultados.md): gates verdes, suite independente 238/259 (as mesmas 21 falhas da R1, causa única: base H2 partilhada), 259/259 com a base isolada, Reviewer PARTIAL (0 A, 3 B, 5 C). Defeitos sistémicos confirmados.

### Basic Auth local para testes manuais (2026-12-04)

A pedido do responsável (testes manuais da API): perfil Spring `local` em `poc\backend` com HTTP Basic e 2 utilizadores de teste: `admin` / `admin123` (só `OSMDbAdmin`) e `registered` / `registered123` (só `Registered`). Sem o perfil nada muda (ADR-0002, sem utilizadores). **Desvio ao ADR-0002** só para desenvolvimento local; os utilizadores e as passwords são públicos de propósito e nunca devem ser ativados fora de uma máquina de desenvolvimento. Está no commit seguinte à tag `r1b-1-output`, que mantém o resultado puro do agente. A reposição para a base (`reset-backend.ps1`) remove-o. Arranque: `.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"`.

## Frontend de teste (2026-12-04)

Objetivo (responsável): gerar um frontend simples para testar o BE e testar a capacidade dos agentes de gerar código e testes de FE. Agente na sessão: Lead; delegação automática (não se compara qualidade entre variantes).

| Decisão | Escolha |
|---|---|
| Node.js | Angular 22 exige Node 22.12 ou superior. Instalado o Node 22.23.5 em paralelo (`%LOCALAPPDATA%\Programs\node22`); o Node 20 continua o predefinido. |
| Âmbito | Lista de pessoas e formulário de ver, criar e atualizar; Transloco en e pt; componentes neutros; sem login. |
| Autenticação | Proxy de desenvolvimento com credenciais Basic fixas (utilizadores do perfil `local`) e seletor de utilizador de teste que envia `X-Dev-User`. Só em `ng serve`, nunca no build de produção. O frontend não trata credenciais. |
| `generate-ts` | Corrigido no original (`examples/contracts`) e na cópia (A6). |
| ACs de FE | Duas US novas, `US-006-FE` (15 ACs → 16) e `US-008-FE` (21), sem alterar o contrato `0.1.0` nem as US de backend. Escritas pelo Analyst. |

Achados desta etapa:
- **Lacuna do contrato:** não há endpoint com o papel do utilizador, por isso "Add Person só para administrador" não é implementável no FE. `ASSUMPTION` (por confirmar): controlos visíveis para todos e o 403 do backend mostrado como mensagem. Esconder por papel exige contrato novo e reabre a modelação.
- **Colisão de rotas:** o contrato usa `servers: /`, logo a API vive em `/people`. As rotas da SPA ficam em `/app/people...`.
- **Types vs cliente:** `@team/contracts` só gera tipos (`openapi-typescript`), não um cliente; a política fala em "cliente gerado". Decisão: um ficheiro de aliases `api-types.ts` e `HttpClient`.
- **Readiness:** 1.º no-go nas duas (ACs ambíguas, colisão de rotas, datas pt); depois de uma ronda de correções, 2.º Readiness em go. Falta a aprovação das ACs pelo responsável.
### Frontend FE-1 (2026-12-04)

ACs de FE aprovadas pelo responsável (com as 10 `ASSUMPTION` listadas nas US). `poc\frontend` criado a partir de `examples/frontend` (tag `base-fe`), implementado pelo agente `Frontend` (tag `fe-1-output`). Resultados e defeitos em [FE-1_Resultados.md](FE-1_Resultados.md): 116 testes verdes, gates PASS, 37/37 ACs com teste, teste real através do proxy OK, Reviewer PARTIAL (2 A, 3 B, 1 C). Achado para o harness: o esqueleto do exemplo viola a política de versão exata do Angular.

Como correr: backend (`poc\backend`, `.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"`) e frontend (`$env:PATH="$env:LOCALAPPDATA\Programs\node22;$env:PATH"; cd poc\frontend; npm start`, abrir `http://localhost:4200/`). Escolher `admin` ou `registered` no cabeçalho.
### Ronda de correções do FE e melhorias do harness (2026-12-07)

Decisões do responsável: (1) ronda de correções do frontend; (2) corrigir o esqueleto no original, numa branch própria (`dev-harness-mor`); (3) ignorar testes de desempenho dos agentes (as repetições R1b-2 e R1b-3 ficam por fazer) e avançar com os restantes testes e melhorias; (4) revisão humana da suite de aceitação mais tarde, com sugestões minhas no fim; (5) desativar as anotações do Angular CLI.

- **FE-2** ([FE-2_Resultados.md](FE-2_Resultados.md)): F1 a F6 corrigidos, 147 testes, gates PASS, F1, F3 e o foco confirmados em Chromium contra o backend, **Reviewer PASS**. Pin exato do Angular e anotações desativadas (`poc` commit `db452ac`).
- **Harness (branch `dev-harness-mor`, ver A8 a A10):** pin exato no esqueleto e gate `angular-pin`; `ac-coverage` por US; correção do modo autónomo dos gates em Windows; melhorias de texto às skills e briefs, sem validação em runs.
- **Sem alterar (propostas para depois):** o DTO gerado `Error` inicia `fieldErrors` como `[]` (contrato ou gerador); `contracts/v0.1.1` para papel do utilizador (esconder "Add person" por papel); R1b-2/3 e R2 em diante, se quiseres voltar a medir desempenho.
### Integração do original (2026-12-07)

Decisões do responsável: alinhar `dev-harness-main` com `dev-harness-main-original` sem alterar o original; fazer push da branch `integrar-original` (feito); no `poc`, **só migrar `application.properties` para `application.yaml`** no backend (feito: `poc` commit "move spring configuration to application.yaml", 90 testes, gate `spring-config-yaml` PASS).

Detalhe da fusão em `AlteracoesAgentes.md` (A11). **O `poc` fica desalinhado do original em dois pontos, por decisão tua:**
- **Angular 22 contra a política (21):** o gate `angular-pin` falha em `poc\frontend`.
- **Socket Pattern e regras de negócio no backend:** `socket-pattern-java` falha em `poc\backend` e `socket-pattern` em `poc\frontend`; as validações de cliente do frontend (em branco, 50 code points) também entram em tensão com a política nova.

Registado como pergunta aberta: regenerar backend e frontend com as skills do original, para medir se os agentes cumprem o Socket Pattern.
## 13. Próximos passos

1. Rever e decidir: corrigir `setup.mjs` (A5)? Aceitar ou corrigir os defeitos B da R1?
2. Revisão humana por amostragem da suite de aceitação e do código R1.
3. Repetir a baseline (R1b-2 e R1b-3) e depois planear R2 em diante. **Lembrete: fixar manualmente o agente Backend e o modelo; registar a versão do Copilot.**