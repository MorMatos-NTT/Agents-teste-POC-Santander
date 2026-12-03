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

## 9. Próximos passos

1. Fase 2: Readiness (go/no-go) sobre as duas US, depois Analyst (`openapi/people.yaml`, US reescritas para API, `modules.md`).
2. Lint e aprovação humana do contrato; wiring do `pom.xml` para `people` (C8); publicar `0.1.0` e congelar.
3. Escrever e congelar a suite de aceitação independente (M2) e a rubrica de defeitos, antes da R1.
4. Fase 3: R1 (baseline) com o agente Backend fixado manualmente.