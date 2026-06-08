---
execution: inline
agent: the-review
inputFile: squads/project-mmai/output/gameplan.json
outputFile: squads/project-mmai/output/gameplan-estrategico.md
---

# Step 08: Síntese Final — Entregáveis

## Context Loading

Carregue estes arquivos antes de executar:
- `squads/project-mmai/output/biomechanical-analysis.json` — análise biomecânica completa
- `squads/project-mmai/output/fighter-metrics.json` — métricas e comparação de matchup
- `squads/project-mmai/output/gameplan.json` — gameplan estratégico com planos A/B/C e counters
- `squads/project-mmai/output/mma-analysis.py` — script Python gerado
- `squads/project-mmai/agents/the-review.agent.md` — persona e princípios de revisão
- `squads/project-mmai/pipeline/data/quality-criteria.md` — critérios de aceitação
- `squads/project-mmai/pipeline/data/output-examples.md` — exemplos de briefing e documento estratégico

## Instruções

### Process

1. **Cross-validação final entre todos os outputs**: Verificar consistência entre biomechanical-analysis.json, fighter-metrics.json e gameplan.json. As fraquezas identificadas na análise são refletidas nos counters do gameplan? Os números são consistentes (ex: edge scores, probabilidades)? Registrar inconsistências para declarar nos entregáveis.

2. **Gerar gameplan-estrategico.md** (documento principal, sem limite de tamanho): Estrutura obrigatória:
   - Header com lutadores, data, rounds, data de geração
   - Executive Summary (max 150 palavras, com probabilidade de vitória do Plano A)
   - Análise do Oponente: pontos fortes + fraquezas ranqueadas com evidências
   - Análise do Lutador: pontos fortes + limitações relevantes para este matchup
   - Comparação de Matchup por dimensão (tabela)
   - Gameplan Primário (Plano A) com breakdown por round
   - Planos de Contingência (Plano B e C) com gatilhos
   - Counters Específicos aos hábitos do oponente
   - Probabilidades de vitória por cenário
   - Limitações da análise (transparência sobre dados incompletos)

3. **Verificar e completar mma-analysis.py se necessário**: Ler o script. Verificar: (a) main() com argparse, (b) `--mock` funcional, (c) ao menos 3 funções de visualização, (d) classify_strike() com lógica real. Se alguma seção estiver incompleta, completar mantendo o estilo do código existente.

4. **Gerar briefing-pre-luta.md** (máximo 1 página / 500 palavras): Estrutura obrigatória:
   - Header com nomes dos lutadores e data
   - 3 FOCOS PRINCIPAIS em destaque (com cue de quando ativar)
   - 3 ALERTAS DE RISCO em destaque
   - Tabela de gameplan por round (objetivos em bullets curtos)
   - Linha final de lembrete do Plano B

5. **Verificar consistência narrativa entre os três entregáveis**: Os três documentos devem contar a mesma história. Probabilidades devem ser idênticas. Número de fraquezas deve ser consistente. Nomenclatura uniforme (mesmo nome do oponente em todos os documentos).

6. **Declarar limitações**: Em ambos os documentos (não no briefing), incluir seção de limitações: "Esta análise é baseada em N lutas. Dados de fadiga têm confiança X%. Análise de vídeo limitada a highlights do oponente." Transparência é parte da qualidade profissional.

## Output Format — gameplan-estrategico.md

```markdown
# Gameplan Estratégico: {Lutador} vs. {Oponente}
**Data da Luta**: YYYY-MM-DD | **Categoria**: ... | **Rounds**: N
**Gerado por**: MMIA Fight Intelligence | **Data de Análise**: YYYY-MM-DD

---

## Executive Summary
[150 palavras máx. Com probabilidade de vitória do Plano A e fator decisivo.]

---

## Análise do Oponente: {Nome} (W-L-D, Stance)
### Pontos Fortes
### Fraquezas (ranqueadas por exploitabilidade)

## Análise do Lutador: {Nome} (W-L-D)
### Pontos Fortes para Este Matchup
### Limitações a Gerenciar

## Comparação de Matchup
| Dimensão | Lutador | Oponente | Edge |
|----------|---------|----------|------|

## Gameplan Primário (Plano A): {Nome do Plano}
### Objetivo
### Breakdown por Round

## Planos de Contingência
### Plano B — {Nome} | Gatilho: ...
### Plano C — {Nome} | Gatilho: ...

## Counters Específicos
| Hábito do Oponente | Cue | Counter |

## Probabilidades de Vitória
## Limitações desta Análise
```

## Output Format — briefing-pre-luta.md

```markdown
# Briefing Pré-Luta
**Lutador**: {Nome} | **Oponente**: {Nome} | **Data**: YYYY-MM-DD

---

## 3 FOCOS PRINCIPAIS
🎯 **FOCO 1 — {título}**: {cue + ação em 2 linhas}
🎯 **FOCO 2 — {título}**: {cue + ação em 2 linhas}
🎯 **FOCO 3 — {título}**: {cue + ação em 2 linhas}

---

## 3 ALERTAS DE RISCO
⚠️ **ALERTA 1**: {condição + ação preventiva}
⚠️ **ALERTA 2**: ...
⚠️ **ALERTA 3**: ...

---

## GAMEPLAN POR ROUND
| Round | Objetivo | Tática |
|-------|----------|--------|

---
**LEMBRE**: Plano A é {estratégia}. Se {gatilho} → Plano B: {ação}.
```

## Veto Conditions

Rejeitar e refazer se qualquer uma destas condições for verdadeira:
1. briefing-pre-luta.md excede 500 palavras — perde sua utilidade como documento pré-luta
2. gameplan-estrategico.md sem seção de Planos de Contingência — gameplan incompleto
3. Números inconsistentes entre briefing e documento estratégico (ex: probabilidades diferentes)

## Quality Criteria

- [ ] gameplan-estrategico.md com todas as seções obrigatórias
- [ ] briefing-pre-luta.md ≤500 palavras com 3 focos e 3 alertas
- [ ] mma-analysis.py funcional verificado (main + argparse + visualizações)
- [ ] Números consistentes entre todos os entregáveis
- [ ] Seção de limitações presente em gameplan-estrategico.md
- [ ] Cada instrução nos documentos é específica e acionável (não genérica)
