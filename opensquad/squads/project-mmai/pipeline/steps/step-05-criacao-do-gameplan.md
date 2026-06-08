---
execution: inline
agent: the-gameplan
inputFile: squads/project-mmai/output/fighter-metrics.json
outputFile: squads/project-mmai/output/gameplan.json
---

# Step 05: Criação do Gameplan

## Context Loading

Carregue estes arquivos antes de executar:
- `squads/project-mmai/output/biomechanical-analysis.json` — padrões biomecânicos, hábitos do oponente, marcadores de fadiga
- `squads/project-mmai/output/fighter-metrics.json` — edges por dimensão, fraquezas do oponente, opportunity windows, probabilidades
- `squads/project-mmai/agents/the-gameplan.agent.md` — persona, princípios e framework estratégico
- `squads/project-mmai/pipeline/data/domain-framework.md` — framework de priorização de gameplan, categorias de risco

## Instruções

Este step é executado inline (na conversa principal) pois requer síntese criativa de alto nível.

### Process

1. **Sintetizar o mapa do matchup**: Listar as top-3 vantagens de matchup do lutador principal sobre o oponente (cruzando pontos fortes do lutador com fraquezas do oponente). Ranquear por exploitability score e janela temporal de maior vantagem.

2. **Definir o Plano A (estratégia primária)**: Com base na vantagem de matchup #1, criar o plano central com: (a) objetivo principal, (b) como ativar e sustentar o plano, (c) instrução por round que reflita o modelo de fadiga, (d) condição de saída (quando mudar para Plano B).

3. **Definir o Plano B (adaptação)**: Identificar o cenário de falha do Plano A. Definir: (a) gatilho de ativação específico (ex: "3+ takedowns bloqueados em R1-R2"), (b) estratégia alternativa baseada na próxima melhor vantagem de matchup, (c) ajuste de instrução por round.

4. **Definir o Plano C (emergência)**: Identificar o cenário de crise (knockdown, perdendo no placar no R4, lesão). Definir: (a) gatilho específico, (b) ações imediatas, (c) objetivo revisado (sobreviver vs. buscar finish agressivo).

5. **Criar lista de counters específicos**: Para cada um dos top-5 hábitos do oponente identificados por The Biomechanical, criar um counter com: (a) o hábito, (b) o "cue" visual de reconhecimento, (c) a ação de resposta exata, (d) prioridade (CRITICAL, HIGH, MEDIUM).

6. **Construir breakdown tático por round**: Para cada round (3 ou 5, conforme a luta), definir: (a) objetivo do round, (b) tática principal (instrução de corner), (c) nível de energia/intensidade, (d) alerta se sair do plano.

7. **Calcular probabilidades por cenário de plano**: Usando os dados de fighter-metrics.json como base, calcular a probabilidade de vitória em cada cenário (Plano A ativado, Plano B necessário, Plano C ativado). Incluir intervalos de confiança.

## Output Format

```json
{
  "gameplan_metadata": {
    "strategist": "the-gameplan",
    "timestamp": "YYYY-MM-DDTHH:MM:SSZ",
    "fighter": "fighter-id",
    "opponent": "opponent-id",
    "fight_rounds": 3,
    "primary_strategy": "..."
  },
  "matchup_advantages": [
    { "rank": 1, "advantage": "...", "edge_score": 0.0, "opportunity_window": "...",
      "fighter_strength_alignment": "...", "opponent_weakness": "..." }
  ],
  "plan_a": {
    "name": "...", "trigger": "...", "objective": "...",
    "phases": { "R1": "...", "R2": "...", "R3": "..." },
    "exit_condition": "..."
  },
  "plan_b": { "name": "...", "trigger": "...", "objective": "...", "key_tactic": "..." },
  "plan_c": { "name": "...", "trigger": "...", "objective": "...", "immediate_actions": [] },
  "specific_counters": [
    { "opponent_habit": "...", "cue": "...", "counter_action": "...", "frequency": "...", "priority": "HIGH" }
  ],
  "round_breakdown": [
    { "round": 1, "objective": "...", "energy_level": "...", "primary_tactic": "...", "alert": "..." }
  ],
  "victory_probabilities": {
    "plano_a_success": { "win_probability": 0.0, "confidence_interval": "0.0-0.0" }
  }
}
```

## Output Example

```json
{
  "gameplan_metadata": {
    "strategist": "the-gameplan",
    "timestamp": "2025-06-10T16:00:00Z",
    "fighter": "joao-silva",
    "opponent": "mike-thompson",
    "fight_rounds": 5,
    "primary_strategy": "wrestling_dominant"
  },
  "matchup_advantages": [
    { "rank": 1, "advantage": "Wrestling em R2-R3 quando Thompson está fadigado",
      "edge_score": +0.28, "opportunity_window": "R2-R3",
      "fighter_strength_alignment": "TDA histórica 63%",
      "opponent_weakness": "Sprawl decai de 78% para 52% em R2-R3" },
    { "rank": 2, "advantage": "Counter no hook esquerdo telegraphado",
      "edge_score": +0.21, "opportunity_window": "todos os rounds",
      "fighter_strength_alignment": "Velocidade de contra-ataque",
      "opponent_weakness": "Cotovelo direito sobe 0.3s antes (7/9 ocorrências)" }
  ],
  "plan_a": {
    "name": "Wrestling Pressure",
    "trigger": "Luta começa — ativar imediatamente",
    "objective": "Controlar o local da luta via wrestling",
    "phases": {
      "R1": "Low kicks, footwork lateral, ZERO clínch. Leitura e setup.",
      "R2": "Jab-jab → single leg, buscar 2 takedowns. G&P se derrubar.",
      "R3": "Manter pressão, Thompson cansado — aumentar tentativas.",
      "R4": "Se na frente: gerir. Se atrás: submissão.",
      "R5": "Volume alto — mostrar atividade para os juízes."
    },
    "exit_condition": "Se 3+ takedowns falharem em R1-R2 → Plano B"
  },
  "plan_b": {
    "name": "Counter Striking",
    "trigger": "3+ takedowns bloqueados em R1-R2",
    "objective": "Acumular strikes de qualidade via counter",
    "key_tactic": "Jab para testar → esperar cotovelo direito subir → right cross"
  },
  "plan_c": {
    "name": "Emergency Protocol",
    "trigger": "Knockdown recebido OU perdendo 3 rounds no R4",
    "objective": "Sobreviver e buscar finish",
    "immediate_actions": ["Se knockdown: clinch para recuperar", "Se placar: buscar submissão imediatamente"]
  },
  "specific_counters": [
    { "opponent_habit": "Telegraphed left hook",
      "cue": "Cotovelo direito de Thompson sobe (janela: 0.3s)",
      "counter_action": "Right cross imediato — treinar até ser reflexo",
      "frequency": "7/9 hooks", "priority": "HIGH" }
  ],
  "round_breakdown": [
    { "round": 1, "objective": "Leitura", "energy_level": "medium", "primary_tactic": "Low kicks + footwork lateral + ZERO clínch", "alert": "Se clínch, sair imediatamente" },
    { "round": 2, "objective": "Wrestling dominance", "energy_level": "high", "primary_tactic": "Jab-jab → single leg", "alert": "Se 2+ sprawls, mudar para counter" }
  ],
  "victory_probabilities": {
    "plano_a_success": { "win_probability": 0.71, "confidence_interval": "0.63-0.79" },
    "plano_b_needed": { "win_probability": 0.55, "confidence_interval": "0.47-0.63" },
    "plano_c_needed": { "win_probability": 0.32, "confidence_interval": "0.24-0.40" }
  }
}
```

## Veto Conditions

Rejeitar e refazer se qualquer uma destas condições for verdadeira:
1. Plano A sem condição de saída (exit_condition) — não existe gameplan sem contingência definida
2. Counters sem "cue" de reconhecimento — um counter sem o gatilho visual não pode ser executado em luta
3. Instruções genéricas sem referência ao oponente específico (ex: "seja mais agressivo" sem contexto)

## Quality Criteria

- [ ] Planos A, B e C presentes com gatilhos de ativação definidos
- [ ] Top-3 vantagens de matchup com evidência de dados
- [ ] Pelo menos 5 counters específicos com cue e counter_action
- [ ] Breakdown tático para todos os rounds previstos
- [ ] Probabilidades de vitória para cada cenário com intervalos de confiança
- [ ] Cada instrução tática referencia padrão específico do oponente (não genérica)
