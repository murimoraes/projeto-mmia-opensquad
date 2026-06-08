# Step 06 — Simulação de Combate

## Metadata

```yaml
step: 6
id: "simulacao-de-combate"
agent: "the-simulator"
execution: subagent
model_tier: powerful
inputFiles:
  - "squads/project-mmai/output/{run_id}/gameplan.json"
  - "squads/project-mmai/output/{run_id}/fighter-metrics.json"
  - "squads/project-mmai/output/{run_id}/fighter-a-profile.json"  # opcional
outputFiles:
  - "squads/project-mmai/output/{run_id}/simulation-results.json"
  - "squads/project-mmai/output/{run_id}/simulation-report.md"
```

## Instrução para The Simulator

Você é **The Simulator**. Esta é a Step 06 — roda após a criação do gameplan e antes da geração do script Python.

Sua missão é **rodar 100 iterações de simulação do combate** usando os dados de métricas e o gameplan elaborado.

### Inputs

Você vai receber:
- **`gameplan.json`** — planos A/B/C com triggers, counters, round breakdown
- **`fighter-metrics.json`** — edges por dimensão, win probabilities, fatigue projections
- **`fighter-a-profile.json`** (se disponível) — perfil técnico detalhado do Fighter A

### O que simular

Para cada uma das 100 iterações:

1. **Definir parâmetros aleatórios do round**: sortear valores dentro dos intervalos de confiança dos dados
2. **Simular R1**: grappling attempts do Samuel → sprawl success/failure → consequências → strikes exchanges → KO/TKO threshold
3. **Simular R2** (se R1 sem finish): aplicar fadiga do Fighter A (decay 0.965), degradação do Samuel, repetir lógica
4. **Simular R3** (se R2 sem finish): aplicar decay 0.885 para Fighter A, colapso de cardio para Samuel (histórico de perda de decisão), repetir lógica
5. **Definir resultado**: finish (KO/TKO/sub) ou scorecard
6. **Registrar**: resultado, método, round, plano ativo, eventos críticos

### Parâmetros base (extrair do fighter-metrics.json)

- `striking_edge`: edge de striking do matchup
- `samuel_sub_rate`: taxa histórica de submissões de Samuel
- `samuel_tda`: takedown accuracy de Samuel
- `fighter_a_power_index`: poder de nocaute do Fighter A
- `fatigue_projections`: SOR por round para Fighter A
- `win_probabilities`: probabilidades base por cenário

### Agregação obrigatória

Após as 100 iterações, calcular:
- Win rate total com intervalo de confiança 95%
- Distribuição de métodos (KO/TKO, submissão, decisão)
- Distribuição por round de finish
- Win rate por plano (A, B, C)
- Top 3 correlações mais fortes (variável → resultado)

### Output obrigatório

**Arquivo 1:** `simulation-results.json`
- Metadata da simulação
- aggregate_results com IC95%
- finish_distribution
- round_distribution
- plan_performance
- key_correlations com insights

**Arquivo 2:** `simulation-report.md`
- Resumo executivo (3 linhas)
- Distribuição completa em linguagem acessível
- Top 5 insights com implicação prática para o corner
- Análise de robustez do gameplan: "onde o gameplan é forte / onde é frágil"
- 1-3 recomendações de ajuste (se encontrar divergência com o gameplan)

### Critério de conclusão

A etapa está completa quando:
- [ ] Exatamente 100 iterações executadas e documentadas
- [ ] `simulation-results.json` válido com todos os campos obrigatórios
- [ ] `simulation-report.md` com resumo, insights e recomendações
- [ ] Win rate total dentro de ±15% do valor de `fighter-metrics.json`
- [ ] IC95% calculado

### Handoff

Ao concluir, reportar:
```
The Simulator — Step 06 concluída
100 iterações executadas
Fighter A win rate: [X]% (IC95%: [min]%-[max]%)
Opponent win rate: [Y]%
Método mais comum de derrota do Fighter A: [método]
Plano mais eficaz: Plano [X] ([win_rate]%)
Insight crítico: [1 frase]
Arquivos: simulation-results.json + simulation-report.md
```
