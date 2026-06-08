# Quality Criteria — MMIA Fight Intelligence

## Critérios de Qualidade por Entregável

### fighter-data.json
- [ ] Histórico completo com record (W-L-D), métodos de vitória/derrota, oponentes
- [ ] Estatísticas de pelo menos 3 lutas recentes (últimos 2 anos preferível)
- [ ] Pelo menos 3 URLs de vídeo válidas por lutador (se disponíveis)
- [ ] Timestamp de coleta incluído (para rastreabilidade)
- [ ] Nenhum campo obrigatório em branco — usar "N/A" ou "not_available" se não encontrado
- [ ] Fonte de cada dado registrada (ufcstats, sherdog, tapology, youtube, manual)

### biomechanical-analysis.json
- [ ] Pelo menos 20 strikes classificados por lutador (para confiabilidade estatística)
- [ ] Cobertura de pelo menos 3 tipos de strikes diferentes
- [ ] Marcadores de fadiga calculados para pelo menos 2 rounds
- [ ] Footwork efficiency indexado (não apenas descritivo)
- [ ] Confiança de detecção reportada por classificação
- [ ] Ao menos 2 padrões de combinação detectados

### fighter-metrics.json
- [ ] SSA, TDA, SOR calculados para ambos os lutadores
- [ ] Power Index calculado com fórmula documentada
- [ ] Comparação de matchup em pelo menos 4 dimensões (striking, grappling, wrestling, submission)
- [ ] Projeção de fadiga para todos os rounds possíveis (3 ou 5 rounds)
- [ ] Janelas de risco identificadas com round e condição
- [ ] Probabilidade de vitória calculada para pelo menos 3 cenários

### gameplan-estrategico.md
- [ ] Executive summary em máximo 150 palavras
- [ ] Pelo menos 3 fraquezas do oponente identificadas e rankeadas
- [ ] Planos A, B e C definidos com condições de ativação claras
- [ ] Breakdown por round com instrução específica para cada round
- [ ] Pelo menos 5 counters específicos a hábitos do oponente
- [ ] Cada instrução é acionável (não vaga como "seia mais agressivo")
- [ ] Probabilidades de vitória por cenário incluídas

### mma-analysis.py
- [ ] Script executa sem erros em Python 3.8+
- [ ] Dependências declaradas em comentário no topo (requirements)
- [ ] Funções documentadas com docstrings mínimas (uma linha)
- [ ] main() com argparse para inputs de lutador e oponente
- [ ] Pelo menos 3 visualizações geradas (heatmap, gráfico de fadiga, comparação matchup)
- [ ] Saída salva em arquivo (não apenas imprime no terminal)
- [ ] Módulos separados por responsabilidade (coleta, análise, visualização)

### briefing-pre-luta.md
- [ ] Cabe em 1 página impressa (máximo 500 palavras)
- [ ] 3 pontos de FOCO principal em negrito
- [ ] 3 ALERTAS de risco em destaque
- [ ] Gameplan por round em formato de bullets curtos
- [ ] Sem jargão excessivo — legível por atleta em estado de aquecimento
- [ ] Data de geração incluída

---

## Rubrica de Pontuação (1-10)

### Coleta de Dados
| Score | Critério |
|-------|----------|
| 1-3 | Dados incompletos, lacunas críticas, fontes não verificadas |
| 4-6 | Dados básicos coletados, algumas lacunas, fontes listadas |
| 7-8 | Dados completos de todas as fontes disponíveis |
| 9-10 | Dados completos + análise temporal + contexto de camp/lesões |

### Análise Biomecânica
| Score | Critério |
|-------|----------|
| 1-3 | <10 strikes classificados, análise superficial ou imprecisa |
| 4-6 | 10-20 strikes, padrões básicos identificados |
| 7-8 | >20 strikes, múltiplos padrões, fadiga detectada |
| 9-10 | >50 strikes, combinações mapeadas, dados cross-validados |

### Análise de Métricas
| Score | Critério |
|-------|----------|
| 1-3 | Apenas stats básicas, sem cálculo de matchup ou projeção |
| 4-6 | Métricas primárias calculadas, comparação simples |
| 7-8 | Todas as métricas + modelo de fadiga + probabilidades |
| 9-10 | Métricas calibradas + análise temporal + anomalias identificadas |

### Gameplan Estratégico
| Score | Critério |
|-------|----------|
| 1-3 | Genérico, poderia servir para qualquer lutador |
| 4-6 | Específico ao oponente, mas vago nas instruções |
| 7-8 | Específico, acionável, com contingências |
| 9-10 | Altamente específico, com drill list, suportado por dados quantitativos |

### Script Python
| Score | Critério |
|-------|----------|
| 1-3 | Não executa ou gera erros críticos |
| 4-6 | Executa mas com funções limitadas ou pouca documentação |
| 7-8 | Funcional, documentado, visualizações geradas |
| 9-10 | Funcional, modular, extensível, visualizações profissionais |

---

## Thresholds de Aceitação
- **Bloqueante**: qualquer entregável com score <5 bloqueia a síntese final
- **Condicional**: score 5-6 passa com nota de advertência no briefing
- **Aprovado**: score ≥7 em todos os entregáveis = pacote completo aprovado
- **Excelência**: score médio ≥8.5 = selo de "análise de nível profissional"
