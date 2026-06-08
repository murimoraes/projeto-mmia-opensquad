# Domain Framework — MMA Fight Analysis

## Metodologia Operacional de 6 Etapas

### Etapa 1: Coleta e Organização de Materiais
**Input**: nomes do lutador e oponente, fontes disponíveis
**Output**: fighter-data.json com todos os materiais organizados

Processo:
1. Buscar histórico completo em Sherdog e Tapology (record, métodos, oponentes)
2. Buscar estatísticas oficiais em UFC Stats (se aplicável)
3. Identificar e listar URLs de vídeos no YouTube (highlights, lutas completas, recentes)
4. Verificar redes sociais para clips de treino públicos
5. Organizar materiais em estrutura JSON padronizada
6. Priorizar material dos últimos 3 fights (forma atual > histórico)

### Etapa 2: Análise de Padrões Biomecânicos
**Input**: fighter-data.json com URLs de vídeo e metadados
**Output**: biomechanical-analysis.json + script Python (mma-analysis.py)

Processo:
1. Configurar pipeline MediaPipe (Pose + Hands se disponível)
2. Processar frames-chave de cada vídeo (sampling inteligente: início de cada exchange)
3. Classificar cada golpe por tipo usando landmarks do esqueleto
4. Mapear footwork: distância percorrida, velocidade de entrada, ângulos preferidos
5. Detectar combinações (sequências de 2+ golpes em <1.5s)
6. Calcular marcadores de fadiga (velocidade do striking, amplitude de movimento por round)
7. Gerar script Python documentado e funcional

### Etapa 3: Análise de Métricas Quantitativas
**Input**: fighter-data.json com estatísticas
**Output**: fighter-metrics.json

Processo:
1. Calcular todas as métricas primárias (SSA, TDA, SOR, PI)
2. Processar breakdown por round para cada luta disponível
3. Calcular comparação de matchup por dimensão (striking, grappling, wrestling, submission)
4. Aplicar modelo de fadiga round-a-round
5. Identificar janelas de risco e oportunidade
6. Calcular probabilidade de vitória por cenário

### Etapa 4: Síntese Estratégica (Gameplan)
**Input**: biomechanical-analysis.json + fighter-metrics.json
**Output**: gameplan.json

Processo:
1. Identificar top-3 fraquezas do oponente (rankeadas por exploitabilidade)
2. Cruzar com pontos fortes do lutador para encontrar vantagens de matchup
3. Definir estratégia primária (Plano A) com fase por fase por round
4. Criar Plano B para se Plano A não funcionar (ex: oponente muda stance)
5. Criar Plano C para cenário de emergência (ex: lutador leva knockdown)
6. Gerar lista de counters específicos para os hábitos mais frequentes do oponente
7. Calcular probabilidades de vitória por cenário de luta

### Etapa 5: Geração do Script Python
**Input**: biomechanical-analysis.json + fighter-metrics.json
**Output**: mma-analysis.py

Processo:
1. Estruturar script com módulos: data loading, pose estimation, strike classification, metrics calculation, visualization
2. Implementar funções para cada análise com documentação inline
3. Gerar visualizações com matplotlib/seaborn: heatmaps de strikes, gráficos de fadiga, comparação de matchup
4. Incluir main() executável com argparse para inputs flexíveis
5. Testar lógica com dados mock antes de finalizar

### Etapa 6: Síntese Final e Entregáveis
**Input**: todos os JSONs + mma-analysis.py
**Output**: gameplan-estrategico.md + briefing-pre-luta.md

Processo:
1. Consolidar insights dos 3 agentes analistas
2. Resolver conflitos ou inconsistências entre análises
3. Gerar documento estratégico completo (gameplan-estrategico.md)
4. Gerar resumo executivo pré-luta de 1 página (briefing-pre-luta.md)
5. Validar que todos os entregáveis estão completos e coerentes

---

## Princípios de Análise

### Hierarquia de Evidências
1. Dados recentes (últimos 3 fights) — peso máximo
2. Dados de oponentes de nível similar — peso alto
3. Dados históricos completos — peso médio
4. Análise visual qualitativa — peso médio (contexto)
5. Projeções e extrapolações — peso baixo (indicativo)

### Regras de Cross-Validação
- Insights biomecânicos devem ter suporte em estatísticas (e vice-versa)
- Uma fraqueza identificada só entra no gameplan se aparecer em ≥2 lutas diferentes
- Projeções de fadiga devem ser calibradas com dados de pace reais do lutador
- Probabilidades de vitória devem ter margem de ±10% declarada

### Framework de Priorização de Gameplan
1. **Explorar**: fraqueza do oponente que é ponto forte do lutador (prioridade máxima)
2. **Neutralizar**: ponto forte do oponente que é fraqueza do lutador (prioridade alta)
3. **Preservar**: ponto forte do lutador que o oponente não ameaça (manter, não arriscar)
4. **Ignorar**: fraqueza de ambos que não afeta o matchup (baixa prioridade)

### Categorias de Risco por Round
- **Verde (baixo risco)**: lutador em vantagem, oponente fadigado ou sem resposta
- **Amarelo (médio risco)**: situação equilibrada, necessita disciplina tática
- **Vermelho (alto risco)**: oponente com vantagem ou lutador em fadiga crítica
- **Checkpoint**: transição de phase, momento de reavaliação do gameplan
