---
execution: subagent
agent: the-metric
inputFile: squads/project-mmai/output/fighter-data.json
outputFile: squads/project-mmai/output/fighter-metrics.json
model_tier: powerful
---

# Step 03: Análise de Métricas

## Context Loading

Carregue estes arquivos antes de executar:
- `squads/project-mmai/output/fighter-data.json` — estatísticas e dados coletados dos lutadores
- `squads/project-mmai/agents/the-metric.agent.md` — persona, princípios e framework analítico
- `squads/project-mmai/pipeline/data/research-brief.md` — fórmulas de métricas, modelo de fadiga, benchmarks
- `squads/project-mmai/pipeline/data/domain-framework.md` — metodologia de análise quantitativa
- `squads/project-mmai/pipeline/data/quality-criteria.md` — critérios de aceitação dos dados

## Instruções

Este step roda em paralelo com o Step 02 (Análise Biomecânica). Ambos leem fighter-data.json mas geram outputs independentes.

### Process

1. **Carregar e categorizar dados**: Ler fighter-data.json. Identificar: (a) quais campos de stats estão disponíveis, (b) quantas lutas têm dados completos, (c) qual a data mais recente dos dados. Calcular `data_confidence` inicial (high >7 fights completos, medium 4-6, low <4).

2. **Calcular métricas primárias para ambos os lutadores**:
   - SSA = significant_strikes_landed / significant_strikes_attempted
   - TDA = takedowns_landed / takedown_attempts
   - SOR = significant_strikes_per_minute
   - Power Index = (ko_wins + tko_wins) / total_fights
   - Documentar fórmula de cada cálculo no JSON (campo `_formula`)

3. **Executar breakdown por round** (se dados disponíveis): Para lutas onde há dados por round, calcular SSA e SOR médios por round. Identificar a tendência: improving, declining, stable. Calcular a taxa de decaimento (%).

4. **Calcular comparação de matchup por dimensão**: Para cada dimensão (striking, grappling, wrestling, submission), calcular edge = métrica_lutador - métrica_oponente (normalizada para escala -1 a +1). Positivo = vantagem do lutador. Registrar confidence de cada edge.

5. **Aplicar modelo de fadiga round-a-round**: Usar decay factors base (R1:1.0, R2:0.965, R3:0.885, R4:0.775, R5:0.76). Ajustar por perfil: wrestler_dominant (wrestling TDA decai 1.5x mais rápido); striker_dominant (striking SOR decai mais devagar). Gerar projeções numéricas por round.

6. **Identificar janelas de risco e oportunidade**: Cruzar o modelo de fadiga com fraquezas identificadas. Para o oponente: em quais rounds suas fraquezas são mais exploitáveis? Para o lutador: em quais rounds ele está mais vulnerável?

7. **Calcular probabilidades de vitória por cenário**: Pelo menos 3 cenários: (a) wrestling_dominant, (b) striking_match, (c) late_rounds. Para cada: probabilidade de vitória do lutador principal + intervalo de confiança ±%.

## Output Format

```json
{
  "analysis_metadata": {
    "analyst": "the-metric",
    "timestamp": "YYYY-MM-DDTHH:MM:SSZ",
    "fighter": "fighter-id",
    "opponent": "opponent-id",
    "data_confidence": "high|medium|low",
    "fights_with_full_data": 0,
    "model_version": "fatigue-decay-v2"
  },
  "fighter_metrics": {
    "primary_stats": { "ssa": 0.0, "tda": 0.0, "sor": 0.0, "power_index": 0.0 },
    "round_breakdown": { "R1": {}, "R2": {}, "R3": {} },
    "fatigue_projection": { "base_sor": 0.0, "projections": { "R1": 0.0, "R2": 0.0 } }
  },
  "opponent_metrics": {
    "primary_stats": {},
    "identified_weaknesses": [
      { "dimension": "...", "evidence": "...", "severity": "high|medium|low", "exploitability": 0.0 }
    ]
  },
  "matchup_comparison": {
    "striking_edge": 0.0, "grappling_edge": 0.0, "wrestling_edge": 0.0, "submission_edge": 0.0
  },
  "risk_windows": [],
  "opportunity_windows": [],
  "victory_scenarios": [
    { "scenario": "...", "fighter_win_probability": 0.0, "confidence_interval": "0.0-0.0" }
  ]
}
```

## Output Example

```json
{
  "analysis_metadata": {
    "analyst": "the-metric",
    "timestamp": "2025-06-10T15:30:00Z",
    "fighter": "joao-silva",
    "opponent": "mike-thompson",
    "data_confidence": "high",
    "fights_with_full_data": 8,
    "model_version": "fatigue-decay-v2"
  },
  "fighter_metrics": {
    "primary_stats": {
      "ssa": 0.58, "ssa_formula": "strikes_landed/strikes_attempted (8 fights)",
      "tda": 0.63, "sor": 6.2,
      "power_index": 0.50, "pi_formula": "(ko_wins:4 + tko_wins:2) / total_fights:12"
    },
    "round_breakdown": {
      "R1": { "ssa": 0.61, "sor": 7.1, "trend": "peak" },
      "R2": { "ssa": 0.59, "sor": 6.8, "trend": "stable" },
      "R3": { "ssa": 0.55, "sor": 5.9, "trend": "declining" },
      "R4": { "ssa": 0.51, "sor": 5.2 }, "R5": { "ssa": 0.49, "sor": 4.7 }
    },
    "fatigue_projection": {
      "base_sor": 6.2, "decay_profile": "wrestler_dominant",
      "projections": { "R1": 6.2, "R2": 5.98, "R3": 5.49, "R4": 4.81, "R5": 4.71 }
    }
  },
  "opponent_metrics": {
    "primary_stats": { "ssa": 0.51, "tda": 0.44, "sor": 5.1, "power_index": 0.47 },
    "identified_weaknesses": [
      { "dimension": "late_round_output", "evidence": "SOR cai 31% do R1 ao R3 (5.8→4.0)", "severity": "high", "exploitability": 0.84 },
      { "dimension": "takedown_defense", "evidence": "Adversários TDA: 62% contra ele nos últimos 3 fights", "severity": "high", "exploitability": 0.78 },
      { "dimension": "wrestling_entry_defense", "evidence": "Sprawl success degrada de 78% para 52% em R2-R3", "severity": "medium", "exploitability": 0.71 }
    ]
  },
  "matchup_comparison": {
    "striking_edge": +0.12, "grappling_edge": +0.28,
    "wrestling_edge": +0.19, "submission_edge": +0.05, "cardio_edge": -0.08
  },
  "opportunity_windows": [
    { "round": "R2-R3", "condition": "wrestling_pressure", "opportunity_level": "HIGH",
      "reason": "Thompson sprawl decay 26%; Silva TDA peak at R2 (0.67)",
      "recommended_action": "Increase takedown frequency in R2-R3" }
  ],
  "victory_scenarios": [
    { "scenario": "wrestling_dominant", "silva_win_probability": 0.71, "confidence_interval": "0.63-0.79" },
    { "scenario": "striking_match", "silva_win_probability": 0.55, "confidence_interval": "0.47-0.63" },
    { "scenario": "late_rounds", "silva_win_probability": 0.68, "confidence_interval": "0.58-0.78" }
  ]
}
```

## Veto Conditions

Rejeitar e refazer se qualquer uma destas condições for verdadeira:
1. Nenhuma métrica primária calculada (SSA, TDA ou SOR ausentes para ambos) — análise de matchup impossível
2. Seção `identified_weaknesses` do oponente ausente — este é o input mais crítico para o gameplan

## Quality Criteria

- [ ] SSA, TDA, SOR e Power Index calculados para ambos os lutadores
- [ ] Fórmulas documentadas para cada métrica (campo `_formula`)
- [ ] Modelo de fadiga aplicado com projeções numéricas por round
- [ ] Comparação de matchup em pelo menos 4 dimensões
- [ ] Fraquezas do oponente ranqueadas por exploitability score
- [ ] Pelo menos 2 opportunity windows identificadas com rounds específicos
- [ ] Probabilidades de vitória com intervalos de confiança para 3 cenários
