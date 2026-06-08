---
execution: subagent
agent: the-biomechanical
inputFile: squads/project-mmai/output/fighter-data.json
outputFile: squads/project-mmai/output/biomechanical-analysis.json
model_tier: powerful
---

# Step 02: Análise Biomecânica

## Context Loading

Carregue estes arquivos antes de executar:
- `squads/project-mmai/output/fighter-data.json` — dados coletados dos lutadores (vídeos, stats, contexto)
- `squads/project-mmai/agents/the-biomechanical.agent.md` — persona, princípios e framework
- `squads/project-mmai/pipeline/data/research-brief.md` — parâmetros MediaPipe, classificação de golpes, vocabulário técnico
- `squads/project-mmai/pipeline/data/domain-framework.md` — metodologia de análise biomecânica
- `squads/project-mmai/pipeline/data/anti-patterns.md` — erros críticos a evitar

## Instruções

### Process

1. **Verificar qualidade dos dados de vídeo disponíveis**: Ler fighter-data.json. Para cada vídeo listado, verificar: tipo (full_fight vs highlights), data, acessibilidade. Se apenas highlights disponíveis, registrar limitação em analysis_metadata. Se resolução <480p ou vídeo inacessível, marcar para usar apenas dados estatísticos.

2. **Configurar e descrever o pipeline MediaPipe**: Especificar os parâmetros de análise: `min_detection_confidence: 0.7`, `min_tracking_confidence: 0.5`, sampling de 1 frame a cada 3-5 (dependendo de 30fps ou 60fps). Documentar as limitações conhecidas (oclusão em grappling, light conditions).

3. **Classificar golpes por tipo**: Para cada strike detectável nos vídeos e/ou descrito no contexto dos dados coletados, classificar usando os landmarks de pose: jab, cross, hook (L/R), uppercut, low kick, body kick, head kick, knee, elbow. Registrar timestamp estimado, confiança (0.0-1.0), mão/pé usado.

4. **Analisar footwork e posicionamento**: Calcular: distância percorrida por round (estimada), velocidade de entrada e saída de range, ângulos preferidos de ataque, tendência de pressão vs. recuo, frequência de pivôs. Expressar como índices normalizados (0.0-1.0).

5. **Detectar combinações e sequências**: Identificar sequências de 2+ strikes em janela de 1.5 segundos. Ranquear as top-5 combinações por frequência. Para cada combo: sequência, frequência, intervalo médio entre strikes em ms.

6. **Identificar hábitos exploráveis do oponente**: Criar seção `identified_habits` para o oponente com: descrição do hábito, frequência, confiança de detecção, flag `counter_opportunity: true/false`. Foco em tells e padrões repetíveis.

7. **Calcular marcadores de fadiga**: Comparar velocidade de arm extension e amplitude de hip rotation entre rounds iniciais (R1-R2) e tardios (R3+). Calcular decay% por round. Para highlights: registrar que cálculo de fadiga não é possível.

## Output Format

O output DEVE seguir esta estrutura:

```json
{
  "analysis_metadata": {
    "analyst": "the-biomechanical",
    "timestamp": "YYYY-MM-DDTHH:MM:SSZ",
    "fighter_analyzed": "fighter-id",
    "opponent_analyzed": "opponent-id",
    "videos_processed": 0,
    "total_strikes_classified": 0,
    "analysis_reliability": "high|medium|low",
    "mediapipe_config": { "min_detection_confidence": 0.7, "sampling_fps": 6 }
  },
  "fighter_biomechanics": {
    "strike_distribution": { "jab": {}, "cross": {}, "...": {} },
    "top_combinations": [],
    "footwork": { "preferred_angle": "...", "mobility_index": 0.0 },
    "fatigue_markers": { "r1_extension_speed_normalized": 1.0, "r3_extension_speed_normalized": 0.0, "notable": "..." }
  },
  "opponent_biomechanics": {
    "strike_distribution": {},
    "identified_habits": [
      { "habit": "...", "description": "...", "frequency": "...", "confidence": 0.0, "counter_opportunity": true }
    ],
    "fatigue_markers": {}
  }
}
```

## Output Example

```json
{
  "analysis_metadata": {
    "analyst": "the-biomechanical",
    "timestamp": "2025-06-10T15:00:00Z",
    "fighter_analyzed": "joao-silva",
    "opponent_analyzed": "mike-thompson",
    "videos_processed": 3,
    "total_strikes_classified": 47,
    "analysis_reliability": "high",
    "mediapipe_config": {
      "min_detection_confidence": 0.7,
      "min_tracking_confidence": 0.5,
      "sampling_fps": 6,
      "limitations": "Grappling ground positions: reduced accuracy due to occlusion"
    }
  },
  "fighter_biomechanics": {
    "strike_distribution": {
      "jab": { "count": 12, "avg_confidence": 0.84, "frequency_per_minute": 3.1 },
      "cross": { "count": 9, "avg_confidence": 0.81, "frequency_per_minute": 2.3 },
      "low_kick_right": { "count": 11, "avg_confidence": 0.72, "frequency_per_minute": 2.8 }
    },
    "top_combinations": [
      { "sequence": ["jab", "cross"], "frequency": 8, "avg_interval_ms": 380, "confidence": 0.85 },
      { "sequence": ["jab", "jab", "cross"], "frequency": 5, "avg_interval_ms": 420, "confidence": 0.78 }
    ],
    "footwork": {
      "preferred_angle": "lateral_right",
      "entry_style": "straight_line",
      "mobility_index": 0.73,
      "pivot_frequency_per_round": 2.1
    },
    "fatigue_markers": {
      "r1_extension_speed_normalized": 1.0,
      "r3_extension_speed_normalized": 0.88,
      "r5_extension_speed_normalized": 0.74,
      "notable": "Queda abrupta em R4+. Wrestling output decai mais rápido que striking."
    }
  },
  "opponent_biomechanics": {
    "strike_distribution": {
      "cross": { "count": 14, "avg_confidence": 0.83, "frequency_per_minute": 3.6 },
      "jab": { "count": 8, "avg_confidence": 0.79 }
    },
    "identified_habits": [
      {
        "habit": "elbow_telegraph_before_left_hook",
        "description": "Levanta cotovelo direito 0.3s antes do hook esquerdo",
        "frequency": "7/9 execuções",
        "confidence": 0.89,
        "counter_opportunity": true
      },
      {
        "habit": "linear_entry_on_takedown",
        "description": "Entrada em linha reta no single leg sem setup de striking",
        "frequency": "4/5 takedown attempts",
        "confidence": 0.82,
        "counter_opportunity": true
      }
    ],
    "fatigue_markers": {
      "r1_extension_speed_normalized": 1.0,
      "r3_extension_speed_normalized": 0.78,
      "notable": "Queda acentuada no R3. Sprawl efetividade degrada de 78% para 52%."
    }
  }
}
```

## Veto Conditions

Rejeitar e refazer se qualquer uma destas condições for verdadeira:
1. Menos de 10 strikes classificados no total — amostra insuficiente para qualquer conclusão estatística
2. Seção `identified_habits` do oponente ausente ou vazia — este é o dado mais crítico para o gameplan
3. Nenhum confidence score presente nas classificações — invalida a confiabilidade de toda a análise

## Quality Criteria

- [ ] Pelo menos 20 strikes classificados no total (lutador + oponente)
- [ ] Confidence scores em todas as classificações (nenhum campo sem este valor)
- [ ] Top combinações detectadas (mínimo 2)
- [ ] Marcadores de fadiga calculados ou justificativa de impossibilidade
- [ ] Hábitos exploráveis do oponente com `counter_opportunity` flag
- [ ] Limitações de análise declaradas em analysis_metadata
