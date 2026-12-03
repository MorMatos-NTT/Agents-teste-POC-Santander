# Alterações aos ficheiros do projeto original

Registo de qualquer alteração a regras, agentes, skills, briefs, gates ou scripts que pertencem ao projeto original, ou seja, tudo o que **não** está em `aux-files_MovieMania-specs-USs/`. Os ficheiros gerados nesta pasta não são listados aqui.

Convenções: um registo por alteração, do mais antigo para o mais recente. Caminhos relativos à raiz `dev-harness-main`. Nenhuma alteração é commitada automaticamente (regra do projeto).

Contexto e decisões: [RegistoDecisoes.md](RegistoDecisoes.md) e [Passos_TesteGerarCodigo.md](Passos_TesteGerarCodigo.md).

---

## Resumo

| # | Data | Tipo | Ficheiros | Decisão | Estado |
|---|---|---|---|---|---|
| A1 | 2026-12-03 | Gate | `gates/lib.mjs`, `gates/run.mjs`, `gates/test/gates.test.mjs` | D1 | Feita, testada |

Alterações previstas (ainda não feitas):

| Previsto | Ficheiros prováveis | Decisão |
|---|---|---|
| Ajustar a skill de testes Java e/ou o brief do Backend para permitir H2 no POC, com ADR de exceção | `stacks/java/skills/java-testing-boot4.md`, eventualmente `core/briefs/backend.md` | D2 |
| Novo script de medição de tokens e custo, com teste | `scripts/usage.mjs`, `scripts/test/usage.test.mjs` | D5 |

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
