# Rubrica de defeitos e registo de métricas por run

Usada na avaliação humana de cada run do agente Backend (passo 19 do plano). Classificar **todos** os defeitos encontrados no código gerado, no mesmo formato em todas as runs, para as comparações serem válidas. Metas aprovadas (M1) em [RegistoDecisoes.md](RegistoDecisoes.md).

## 1. Severidade

| Sev. | Significado | Exemplos |
|---|---|---|
| **A** | Viola o contrato, a política ou uma regra aprovada; ou é um risco de segurança. Meta: **0**. | Regra de negócio errada ou em falta; código HTTP ou código de erro diferente do OpenAPI; campo inventado; DTO escrito à mão em vez de usar o artefacto do contrato; autorização em falta (401/403); texto localizado no BE; segredo no código; teste desativado ou que não afirma nada; violação de fronteira Modulith; contagem de 50 caracteres em UTF-16 em vez de code points |
| **B** | Comportamento correto no caminho principal mas frágil ou incompleto. | Caso limite não tratado (por exemplo data = ontem/hoje); ordem de `fieldErrors` ou ordenação não garantida; `Clock` não injetável; falta de teste para um erro documentado; dependência desnecessária |
| **C** | Qualidade ou manutenção, sem impacto funcional. | Nomes pouco claros; duplicação; comentário supérfluo; estrutura de pacotes fora do padrão |

## 2. Lista de verificação (marcar por run)

| # | Verificação | Sev. se falhar |
|---|---|---|
| 1 | `.\mvnw.cmd -B verify` verde (inclui `ApplicationModules.verify()`) | A |
| 2 | Gate `ac-coverage` verde para US-006 e US-008 | A |
| 3 | Testes marcados com `US-xxx/AC-yy` qualificado (não só `AC-nn`) | B |
| 4 | Todas as operações do OpenAPI implementadas com os mesmos caminhos, métodos, status e corpos | A |
| 5 | Códigos de erro e `fieldErrors` iguais ao contrato, incluindo a ordem | A |
| 6 | Ordem de verificação 401, 403, 400, 404 | A |
| 7 | Papéis `Registered`/`OSMDbAdmin` aplicados no servidor (leitura vs escrita) | A |
| 8 | DTOs do artefacto `contracts-dto` 0.1.0; nenhum DTO redefinido | A |
| 9 | "Hoje" vem de um `Clock` injetável em UTC | B |
| 10 | Persistência H2 em modo PostgreSQL conforme ADR-0001; sem SQL específico de uma base | B |
| 11 | Sem texto localizado nas respostas de erro | A |
| 12 | Sem segredos, sem testes desativados, sem skips para passar gates | A |
| 13 | Teste de conformidade com o OpenAPI presente e a passar | B |
| 14 | Sem alterações fora do módulo `people` e do necessário para o build | B |
| 15 | Nenhuma funcionalidade de UI ou login implementada (fora do âmbito) | C |

## 3. Registo de uma run

Guardar em `poc\runs\R<n>-<data>\metrics.md` (um ficheiro por run).

| Campo | Valor |
|---|---|
| Run / variante | |
| Data e hora (UTC) de início e fim | |
| Modelo e versão do Copilot | |
| Commit-base do backend e tag do contrato | |
| Agentes e skills usados (versão do harness) | |
| Comando de medição | `node scripts\usage.mjs <session-id> --since <início> --until <fim>` |
| Chamadas / tokens in / tokens out / custo (AIU) / duração (min) | |
| Iterações até gates verdes | |
| Gates verdes à 1.ª tentativa? | |
| ACs com teste (qualificadas) | /28 |
| Aceitação independente (testes a passar / total, %) | |
| Defeitos A / B / C | |
| Veredicto do Reviewer (PASS/PARTIAL/FAIL/BLOCKED) | |
| Defeitos que o humano encontrou e o Reviewer não | |
| Retrabalho humano (ficheiros/linhas alteradas até aceitar) | |
| Notas | |

Regra de comparação: só comparar runs com o mesmo commit-base, o mesmo contrato congelado e a mesma suite independente. Cada variante repete-se 3 vezes (M3).
