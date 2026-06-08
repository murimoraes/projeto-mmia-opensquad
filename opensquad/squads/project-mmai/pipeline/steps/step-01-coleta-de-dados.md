---
execution: subagent
agent: the-collector
outputFile: squads/project-mmai/output/fighter-data.json
model_tier: fast
---

# Step 01: Coleta de Dados

## Context Loading

Carregue estes arquivos antes de executar:
- `squads/project-mmai/agents/the-collector.agent.md` — persona e princípios do agente
- `squads/project-mmai/pipeline/data/research-brief.md` — fontes de dados disponíveis, URLs, vocabulário técnico
- `squads/project-mmai/pipeline/data/domain-framework.md` — metodologia de análise e hierarquia de evidências
- `squads/project-mmai/pipeline/data/anti-patterns.md` — erros críticos a evitar na coleta

## Instruções

### Inputs necessários
Antes de iniciar, confirme com o usuário:
1. **Nome do lutador principal** (o atleta que está sendo preparado)
2. **Nome do oponente** (o adversário a ser analisado)
3. **Número de rounds da luta** (3 ou 5)
4. Se há materiais adicionais para upload manual

### Process

1. **Criar estrutura base do JSON**: Iniciar fighter-data.json com metadata (timestamp, completeness_score placeholder, data_age_warning: false), seções vazias para fighter e opponent, e lista vazia de videos.

2. **Buscar dados do lutador principal**: Consultar Sherdog.com e Tapology.com em sequência. Extrair: record (W-L-D), métodos de vitória por tipo (KO, TKO, submissão, decisão), organizações, camp atual, stance (orthodox/southpaw), reach e height se disponíveis. Verificar em 2 fontes os dados críticos (record). Consultar UFC Stats se o lutador competiu no UFC.

3. **Buscar dados do oponente**: Mesma sequência do lutador principal. Atenção especial para: últimas 3 lutas (form atual), método de derrota mais recente, fraquezas evidentes no histórico.

4. **Buscar e validar vídeos**: Para cada lutador, executar buscas: "{nome} full fight", "{nome} UFC highlights", "{nome} MMA". Listar as URLs encontradas. Para cada URL, verificar acessibilidade. Priorizar: (a) lutas completas recentes (≤2 anos), (b) highlights técnicos, (c) sparring público. Registrar tipo e data de cada vídeo.

5. **Buscar informações contextuais**: Camp atual, treinadores conhecidos, notícias recentes sobre lesões ou mudanças de peso. Registrar na seção "context" do JSON.

6. **Calcular completeness_score e finalizar**: Contar campos obrigatórios preenchidos / total de campos obrigatórios. Registrar quaisquer campos como "not_available" com nota. Salvar fighter-data.json.

## Output Format

O output DEVE seguir esta estrutura exata:

```json
{
  "collection_metadata": {
    "timestamp": "YYYY-MM-DDTHH:MM:SSZ",
    "collector": "the-collector",
    "completeness_score": 0.0,
    "data_age_warning": false,
    "limited_data_warning": false
  },
  "fighter": {
    "id": "fighter-id-slug",
    "name": "Nome Completo",
    "record": "W-L-D",
    "weight_class": "...",
    "stance": "Orthodox|Southpaw",
    "reach_inches": 0,
    "team": "...",
    "recent_form": "W-W-L (últimas 3)",
    "sources": ["sherdog", "tapology"]
  },
  "fighter_stats": {
    "significant_strike_accuracy": 0.0,
    "takedown_accuracy": 0.0,
    "strike_output_per_minute": 0.0,
    "ko_wins": 0,
    "tko_wins": 0,
    "submission_wins": 0,
    "fights_analyzed": 0,
    "source": "..."
  },
  "fighter_videos": [
    { "url": "...", "title": "...", "type": "full_fight|highlights", "date": "YYYY-MM-DD", "verified_accessible": true }
  ],
  "opponent": { "...": "..." },
  "opponent_stats": { "...": "..." },
  "opponent_videos": []
}
```

## Output Example

```json
{
  "collection_metadata": {
    "timestamp": "2025-06-10T14:30:00Z",
    "collector": "the-collector",
    "completeness_score": 0.87,
    "data_age_warning": false,
    "limited_data_warning": false
  },
  "fighter": {
    "id": "joao-silva",
    "name": "João Silva",
    "record": "12-3-0",
    "weight_class": "Welterweight",
    "stance": "Orthodox",
    "reach_inches": 76,
    "height_inches": 70,
    "age": 28,
    "team": "American Top Team Brasil",
    "nationality": "Brazilian",
    "recent_form": "W-W-L (últimas 3)",
    "sources": ["sherdog", "tapology", "ufcstats"]
  },
  "fighter_stats": {
    "significant_strike_accuracy": 0.58,
    "takedown_accuracy": 0.63,
    "strike_output_per_minute": 6.2,
    "submission_attempts_per_fight": 1.8,
    "fights_analyzed": 8,
    "ko_wins": 4,
    "tko_wins": 2,
    "submission_wins": 3,
    "decision_wins": 3,
    "source": "ufcstats"
  },
  "fighter_videos": [
    {
      "url": "https://youtube.com/watch?v=example1",
      "title": "João Silva vs. Opponent Full Fight",
      "type": "full_fight",
      "date": "2024-11-15",
      "verified_accessible": true
    },
    {
      "url": "https://youtube.com/watch?v=example2",
      "title": "João Silva 2024 Highlights",
      "type": "highlights",
      "date": "2024-12-01",
      "verified_accessible": true
    }
  ],
  "opponent": {
    "id": "mike-thompson",
    "name": "Mike Thompson",
    "record": "18-5-0",
    "stance": "Southpaw",
    "reach_inches": 74,
    "team": "Jackson-Wink MMA",
    "recent_form": "W-W-W (últimas 3)",
    "sources": ["sherdog", "tapology"]
  },
  "opponent_stats": {
    "significant_strike_accuracy": 0.51,
    "takedown_accuracy": 0.44,
    "strike_output_per_minute": 5.1,
    "ko_wins": 7,
    "source": "ufcstats"
  },
  "opponent_videos": [
    {
      "url": "https://youtube.com/watch?v=example3",
      "title": "Mike Thompson Recent Fight",
      "type": "full_fight",
      "date": "2025-02-20",
      "verified_accessible": true
    }
  ]
}
```

## Veto Conditions

Rejeitar e refazer se qualquer uma destas condições for verdadeira:
1. JSON inválido ou não parseável — o output inteiro é inutilizável
2. Seção "fighter" ou "opponent" completamente vazia — análise subsequente impossível sem dados dos lutadores
3. completeness_score < 0.4 sem nota de justificativa — indica coleta incompleta não declarada
4. URLs de vídeo sem campo "verified_accessible" — agentes downstream precisam saber se o vídeo é acessível

## Quality Criteria

- [ ] JSON válido e bem formatado
- [ ] Record de ambos os lutadores verificado em 2+ fontes
- [ ] Pelo menos 1 vídeo por lutador (ou "not_available" explícito)
- [ ] completeness_score calculado e incluído
- [ ] Fonte de cada bloco de dados documentada
- [ ] Campos ausentes marcados como "not_available" (não omitidos)
