# PROJECT MMAI — Contexto Completo do Projeto

> **Finalidade deste arquivo:** Preservar o contexto integral do projeto após compactação de contexto.
> Leia este arquivo no início de qualquer nova sessão relacionada ao PROJECT MMAI.

---

## 1. Visão Geral

**PROJECT MMAI** (MMA Intelligence Analysis) é um sistema multi-agente de análise tática de MMA construído sobre o framework **Opensquad**. O objetivo é processar dados reais de lutadores — vídeos, estatísticas, histórico de lutas — e produzir análises biomecânicas quantitativas e gameplans estratégicos defensáveis para uso em preparação de combate.

**Responsável:** Murilo  
**Idioma de output:** Português (Brasil)  
**Framework:** Opensquad (multi-agent orchestration para Claude Code)  
**Squad code:** `project-mmai`  
**Diretório do squad:** `squads/project-mmai/`

---

## 2. Problema que o Sistema Resolve

Um lutador de MMA enfrenta um oponente específico. Para maximizar suas chances de vitória, ele precisa de:

1. **Perfil completo do oponente** — estatísticas de luta, tendências técnicas, padrões de golpes, histórico de performance
2. **Análise biomecânica quantitativa** — não opiniões, mas métricas: velocidade de golpes, rotação de quadril, eficiência de footwork, padrões de fadiga
3. **Projeção de performance** — como o oponente performa no round 3? Quando o cardio dele cai? Quais são seus gatilhos de resposta?
4. **Gameplan tático** — estratégia round-a-round com planos de contingência e probabilidades de vitória por cenário

O sistema coleta, analisa e sintetiza tudo isso automaticamente, entregando um pacote completo pronto para uso em treino.

---

## 3. Arquitetura do Sistema

### Padrão de Orquestração

```
[User Input: fighter names, fight details]
            ↓
   [Pipeline Runner — Orchestrator]
    ↙        ↓        ↓        ↘
[Collector] [Biomechanical] [Metric] [Gameplan]
            ↘        ↓        ↙
         [Review — Final Package]
            ↓
[Output: JSON + Strategic Doc + Python Script + Briefing]
```

O **Pipeline Runner do Opensquad** exerce o papel de orquestrador central (coordena agentes, gerencia handoffs, escreve state.json para o dashboard).

---

## 4. Os 5 Agentes

### 🔍 The Collector
**Responsabilidade:** Coleta e estruturação de todos os dados dos lutadores.

**O que faz:**
- Busca estatísticas completas em UFC Stats, Sherdog, Tapology e fontes públicas via `web_search` + `web_fetch`
- Localiza e lista vídeos de lutas completas e highlights no YouTube
- Coleta: record de lutas, método de vitórias/derrotas, striking accuracy, takedown defense, sig. strikes landed/absorbed, cardio indicators (pace por round)
- Compila perfil de ambos os lutadores (nosso lutador + oponente) em JSON estruturado
- Documenta lacunas de dados e confiabilidade das fontes

**Output:** `fighter-profiles.json`, `fight-history.json`, lista de URLs de vídeo

**Execução:** subagente (background)  
**Tarefas:** `pesquisar-lutadores.md`

---

### 🦴 The Biomechanical
**Responsabilidade:** Análise de padrões de movimento e geração do script Python de visão computacional.

**Duas tarefas sequenciais:**

**Tarefa 1 — Análise de Padrões:**
- Analisa dados do The Collector para inferir padrões biomecânicos
- Classifica golpes por tipo, velocidade estimada e eficiência
- Detecta sequências de combinações recorrentes (ex: jab-cross-hook com freq. 3x/round)
- Identifica hábitos técnicos, tells e tendências de footwork
- Quantifica tudo em métricas (nunca afirmações vagas)
- Output: `pattern-analysis.json` seguindo o schema do spec

**Tarefa 2 — Script Python:**
- Gera `mma-analysis.py` com:
  - Skeleton tracking 21 pontos (MediaPipe)
  - Classificação de golpes por tipo
  - Cálculo de Power Index
  - Análise de footwork e weight distribution
  - Detecção de combinações e frequência
  - Export de resultados em JSON
- O script é funcional e executável com `pip install mediapipe opencv-python`

**Output:** `pattern-analysis.json`, `mma-analysis.py`  
**Execução:** subagente  
**Tarefas:** `analisar-padroes.md` → `gerar-script-cv.md`

---

### 📊 The Metric
**Responsabilidade:** Análise de performance física e projeção de matchup.

**O que faz:**
- Modela capacidade cardiovascular (VO2 estimado, lactate threshold, ritmo sustentável)
- Calcula Power Index normalizado pela divisão de peso
- Projeta performance round-a-round com modelo de fadiga:
  - R1: 100% | R2: 95-98% | R3: 85-92% | R4: 70-85% | R5: 76%
- Compara lutadores em 5 dimensões: reach, power, speed, cardio, técnica
- Identifica janelas de risco (rounds em que o lutador fica vulnerável)
- Calcula probabilidade de finalização por período

**Output:** `fighter-metrics.json`, `matchup-comparison.json`  
**Execução:** subagente  
**Tarefas:** `analisar-metricas.md`

---

### 🎯 The Gameplan
**Responsabilidade:** Síntese estratégica e elaboração do gameplan.

**O que faz:**
- Lê outputs de The Biomechanical e The Metric
- Define objetivo estratégico primário: dano acumulado / controle de pontos / atrito de cardio
- Determina distância ótima de combate (range, middle, clinch)
- Elabora breakdown round-a-round com intensidade, volume e foco de cada round
- Define sequências específicas de combinações com taxa de sucesso esperada
- Monta plano de contingência para 4 cenários: perdendo nos pontos R2, oponente controlando clinch, absorvendo dano pesado, oponente fadiga cedo
- Calcula probabilidades de vitória: por decisão, por finalização, por perda
- Lista os 3 fatores críticos de sucesso e os 3 fatores que causarão derrota

**Output:** `gameplan.json`, `gameplan-estrategico.md`  
**Execução:** subagente  
**Tarefas:** `sintetizar-gameplan.md`

---

### ✅ The Review
**Responsabilidade:** Revisão de qualidade de todos os outputs e empacotamento dos entregáveis finais.

**Duas tarefas sequenciais:**

**Tarefa 1 — Revisão de Qualidade:**
- Avalia cada output dos 4 agentes contra critérios específicos
- Verifica: todas as métricas têm contexto comparativo? Todas as recomendações citam dados? O gameplan é consistente com as análises? As probabilidades somam 100%?
- Produz veredicto estruturado: APROVAR / REJEITAR / APROVAR COM RESSALVAS
- Em caso de rejeição, lista as correções necessárias com especificidade

**Tarefa 2 — Empacotamento:**
- Gera `gameplan-estrategico.md` — documento estratégico completo com:
  - Perfis dos lutadores
  - Análise biomecânica
  - Projeção de performance por round
  - Gameplan primário e contingências
  - Contadores específicos aos hábitos do oponente
  - Probabilidades de vitória
- Gera `briefing-pre-luta.md` — resumo executivo de 1 página:
  - Top 3 vantagens do nosso lutador
  - Top 3 fraquezas do oponente a explorar
  - Gameplan em 5 bullets
  - Probabilidade de vitória principal
- Consolida `mma-analysis.py` com comentários finais

**Output:** Pacote completo de entregáveis  
**Execução:** inline (o usuário vê o review em tempo real)  
**Tarefas:** `revisar-outputs.md` → `empacotar-entregaveis.md`

---

## 5. Pipeline Completo (8 Steps)

```
Step 1 — [CHECKPOINT] Defina os Lutadores
  Input: usuário digita nomes, categoria de peso, data da luta
  Output: squads/project-mmai/output/{run_id}/fight-brief.md

Step 2 — [The Collector] Pesquisa de Dados
  Input: fight-brief.md
  Output: fighter-profiles.json, fight-history.json, video-urls.md
  Execução: subagente

Step 3 — [CHECKPOINT] Validação de Dados
  Usuário revisa os dados coletados, adiciona arquivos manuais se necessário
  Output: validation-notes.md

Step 4 — [The Biomechanical] Análise de Padrões + Script Python
  Input: fighter-profiles.json, fight-history.json + qualquer arquivo manual
  Output: pattern-analysis.json, mma-analysis.py
  Execução: subagente

Step 5 — [The Metric] Análise de Performance
  Input: fighter-profiles.json, pattern-analysis.json
  Output: fighter-metrics.json, matchup-comparison.json
  Execução: subagente

Step 6 — [The Gameplan] Síntese Estratégica
  Input: pattern-analysis.json, fighter-metrics.json
  Output: gameplan.json, gameplan-estrategico-draft.md
  Execução: subagente

Step 7 — [CHECKPOINT] Revisão do Gameplan
  Usuário lê o draft do gameplan e aprova, rejeita ou pede ajustes
  Output: gameplan-feedback.md

Step 8 — [The Review] Revisão + Empacotamento Final
  Input: todos os outputs anteriores + gameplan-feedback.md
  Output: gameplan-estrategico.md, briefing-pre-luta.md, mma-analysis.py (final)
  Execução: inline
```

---

## 6. Entregáveis Finais

| Arquivo | Descrição |
|---------|-----------|
| `gameplan-estrategico.md` | Documento estratégico completo: perfis, biomecânica, projeção de fadiga, gameplan por round, contingências, probabilidades |
| `mma-analysis.py` | Script Python funcional com MediaPipe skeleton tracking, classificação de golpes, análise de footwork, export JSON |
| `briefing-pre-luta.md` | Resumo executivo de 1 página para uso direto no dia da luta |

---

## 7. Especificações Técnicas dos Agentes

### Schema JSON — The Biomechanical (pattern-analysis.json)

```json
{
  "timestamp": "00:45",
  "phase": "striking exchange",
  "pose": {
    "head": {"x": 320, "y": 180, "confidence": 0.95},
    "shoulder_r/l": {"x": ..., "confidence": ...},
    "elbow_r/l": ..., "hip_r/l": ..., "knee_r/l": ..., "ankle_r/l": ...
  },
  "current_strike": {
    "type": "cross", "hand": "right", "velocity_estimate": "8.5 m/s",
    "hip_rotation": "85%", "power_index": 7.8, "target_zone": "head",
    "landed": true, "recovery_time": 1.2
  },
  "footwork": {
    "stance": "orthodox", "weight_distribution": "60% front / 40% back",
    "distance_from_opponent": "85 cm", "step_frequency": "2.1 steps/second"
  },
  "patterns": {
    "detected_combo": "jab-cross-hook", "combo_success_rate": 0.67,
    "preferred_range": "medium (75-150cm)", "strike_accuracy": 0.72
  },
  "technical_habits": {
    "tells": ["shoulder dip before cross", "hip reset before kicks"],
    "fatigue_indicators": ["slower hand speed after round 2"]
  },
  "efficiency": {
    "overall_efficiency_score": 0.70, "confidence": 0.85
  }
}
```

### Schema JSON — The Metric (fighter-metrics.json)

```json
{
  "fighter_id": "...",
  "fitness_profile": {
    "estimated_vo2_max": "52 ml/kg/min",
    "cardio_ranking_vs_division": "above average (75th percentile)"
  },
  "power_metrics": {
    "strike_power_index": 7.6,
    "projected_power_by_round": {"R1":"100%","R2":"98%","R3":"92%","R4":"85%","R5":"78%"}
  },
  "fatigue_projection": {
    "round_by_round": {
      "R3": {"capacity_percentage": 88, "risk_level": "medium",
             "critical_point": "Takedown vulnerability increases by 15%"}
    }
  },
  "win_probability": {
    "decision_win_probability": 0.48,
    "finish_win_probability": 0.18,
    "loss_probability": 0.34
  }
}
```

### Schema JSON — The Gameplan (gameplan.json)

```json
{
  "primary_gameplan": {
    "strategic_objective": "...",
    "optimal_range": "middle distance (75-150cm)",
    "key_sequences": [
      {"combo": "jab-cross-hook", "success_target": "> 60%", "frequency_per_round": 2}
    ],
    "round_breakdown": {
      "R1": {"objective": "...", "volume": "moderate", "intensity": "medium"},
      "R2": {"objective": "...", "volume": "high", "intensity": "high"}
    }
  },
  "secondary_gameplan_contingencies": [...],
  "win_probability": {
    "decision_win_probability": 0.48,
    "finish_win_probability": 0.18,
    "loss_probability": 0.34
  },
  "critical_success_factors": {
    "must_happen_to_win": ["...", "...", "..."],
    "will_likely_cause_loss": ["...", "...", "..."]
  }
}
```

---

## 8. Fontes de Dados

| Fonte | Tipo | Acesso |
|-------|------|--------|
| UFC Stats (ufcstats.com) | Estatísticas oficiais de luta | web_fetch |
| Sherdog (sherdog.com) | Histórico completo de lutas | web_fetch |
| Tapology (tapology.com) | Rankings, perfis, análises | web_fetch |
| YouTube | Vídeos de lutas e highlights | web_search (URLs) |
| Upload manual | Vídeos locais, planilhas | fornecidos pelo usuário |

---

## 9. Status do Projeto

| Fase | Status | Arquivo |
|------|--------|---------|
| Discovery | ✅ Concluído | `squads/project-mmai/_build/discovery.yaml` |
| Investigation | ⏭️ Pulado (decisão do usuário) | — |
| Design | 🔄 Em aprovação | — |
| Build | ⏳ Pendente | — |
| Execução | ⏳ Pendente | — |

### Arquivos já criados
- `_opensquad/_memory/company.md` — contexto do projeto MMIA
- `_opensquad/_memory/preferences.md` — Murilo, PT-BR, claude-code
- `squads/project-mmai/_build/discovery.yaml` — output da fase Discovery
- `squads/project-mmai/PROJECT-MMAI-CONTEXT.md` — este arquivo

---

## 10. Decisões de Design

| Decisão | Justificativa |
|---------|---------------|
| Sem agente Orquestrador separado | O Pipeline Runner do Opensquad já orquestra. Evita redundância (YAGNI). |
| The Biomechanical tem 2 tarefas | Análise e geração de script são etapas distintas mas do mesmo especialista |
| The Review faz empacotamento | Revisão e síntese final são responsabilidade do mesmo agente para garantir coerência |
| 3 checkpoints no pipeline | Garantem que o usuário valida dados, aprova gameplans antes de continuar |
| Execução subagente para análise | Steps técnicos rodam em background; The Review é inline para visibilidade |
| Python script gerado, não executado | Visão computacional (MediaPipe) requer ambiente local com dependências específicas |

---

## 11. Próximos Passos

### Para retomar em nova sessão:
1. Leia este arquivo (`PROJECT-MMAI-CONTEXT.md`)
2. Leia `squads/project-mmai/_build/discovery.yaml`
3. Verifique se `squads/project-mmai/_build/design.yaml` já existe
4. Se design.yaml existir → iniciar Phase 4 (Build)
5. Se não existir → o design foi aprovado com os nomes abaixo, escrever design.yaml e iniciar Build

### Design aprovado (aguardando Build):
- Squad: `project-mmai`
- 5 agentes: The Collector, The Biomechanical, The Metric, The Gameplan, The Review
- Pipeline: 8 steps com 3 checkpoints
- Entregáveis: gameplan-estrategico.md + mma-analysis.py + briefing-pre-luta.md

### Comando para iniciar o Build:
```
/opensquad — selecionar "Run an existing squad" ou continuar a criação do squad project-mmai
```
Ou diretamente: leia `_opensquad/core/prompts/build.prompt.md` e execute o Build com base em `squads/project-mmai/_build/discovery.yaml` e o design aprovado descrito neste arquivo.

---

## 12. Referências Técnicas

- **Spec original completo dos agentes:** fornecido pelo usuário na sessão de criação (inclui system prompts detalhados para todos os agentes, schemas JSON de input/output, roadmap de implementação em 4 fases)
- **Framework:** `_opensquad/core/runner.pipeline.md` (Pipeline Runner)
- **Best practices consultadas:** `data-analysis.md`, `researching.md`, `strategist.md`, `technical-writing.md`, `review.md`
- **Opensquad CLAUDE.md:** documentação do framework em `CLAUDE.md` (raiz do repositório)
