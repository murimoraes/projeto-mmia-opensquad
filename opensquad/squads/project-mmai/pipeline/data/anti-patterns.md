# Anti-Patterns — MMIA Fight Intelligence

## Erros Críticos a Evitar

### 1. Análise Genérica sem Especificidade de Matchup
**Problema**: Criar um gameplan que poderia se aplicar a qualquer lutador contra qualquer oponente.
**Sintomas**: Frases como "seja mais agressivo", "use seu jab mais", sem referência a padrões específicos do oponente.
**Impacto**: Gameplan inútil na prática — o lutador não sabe O QUE fazer diferente contra ESSE oponente específico.
**Correção**: Cada instrução deve incluir: QUANDO (condição específica), O QUÊ (ação específica), POR QUÊ (fraqueza explorada com dado).

### 2. Usar Apenas Highlights para Análise Biomecânica
**Problema**: Highlights mostram os melhores momentos, criando viés de seleção grave.
**Sintomas**: Análise superestima habilidade do lutador; não detecta desgaste ou hesitação em rounds tardios.
**Impacto**: Gameplan supõe que oponente sempre vai performar no seu melhor nível.
**Correção**: Usar lutas completas, focar nos rounds 3-5 para detectar padrões de fadiga reais.

### 3. Ignorar o Modelo de Fadiga
**Problema**: Tratar o lutador como tendo performance constante do R1 ao R5.
**Sintomas**: Gameplan sem breakdown por round, ou breakdown idêntico em todos os rounds.
**Impacto**: Estratégia que funciona no R1 pode ser desastrosa no R4 quando oponente está fadigado/o lutador está fadigado.
**Correção**: Aplicar sempre o modelo de fadiga e ajustar strategy por round com base em output esperado.

### 4. Confundir Correlação com Tendência Exploitável
**Problema**: "Oponente perdeu 3 das últimas 4 lutas" não significa que há fraqueza técnica específica.
**Sintomas**: Incluir dados de resultado (W/L) como prova de fraqueza técnica.
**Impacto**: Gameplan baseado em dados espúrios que não se traduz em vantagem técnica real.
**Correção**: Toda fraqueza identificada deve ter evidência técnica direta (padrão biomecânico ou métrica), não apenas resultado de luta.

### 5. Baixa Confiança no Skeleton Tracking sem Aviso
**Problema**: Processar vídeo de baixa qualidade ou com oclusão e reportar resultados como se fossem confiáveis.
**Sintomas**: Classificar golpes com confiança <0.5 sem flag; analisar grappling no solo com MediaPipe sem cautela.
**Impacto**: Análise biomecânica incorreta contamina todo o pipeline subsequente.
**Correção**: Sempre reportar confidence score; usar threshold mínimo de 0.65 e flaggar análises abaixo de 0.5 como "baixa confiança".

### 6. Gameplan sem Plano de Contingência
**Problema**: Criar apenas um plano (Plano A) sem previsão para quando ele falhar.
**Sintomas**: Gameplan sem seção de contingência; "se não funcionar, improvise".
**Impacto**: Em situação adversa na luta, o lutador não sabe o que fazer, leva decisão ruim sob stress.
**Correção**: SEMPRE incluir Plano B (oponente adapta) e Plano C (emergência/knockdown).

### 7. Script Python sem Dados de Teste
**Problema**: Entregar script que só funciona com os dados exatos daquela análise.
**Sintomas**: Hardcoded IDs, paths absolutos, sem argparse, sem tratamento de erro.
**Impacto**: Script inutilizável para futuras análises; não pode ser reutilizado.
**Correção**: main() com argparse, paths relativos, dados mock para teste, try/except nos pontos críticos.

### 8. Briefing com Excesso de Informação
**Problema**: Tentar incluir todo o gameplan no briefing pré-luta de 1 página.
**Sintomas**: Briefing com >600 palavras, múltiplas tabelas, textos longos.
**Impacto**: Lutador não consegue processar a informação no estado mental pré-luta.
**Correção**: Briefing = 3 focos + 3 alertas + rounds em bullets. Todo o resto vai no gameplan estratégico completo.

---

## Problemas Comuns de Pipeline

### Cross-Validação Negligenciada
Não comparar o output da análise biomecânica com as estatísticas. Os dois devem contar a mesma história; se divergirem, investigar.

### Dados Desatualizados
Usar estatísticas com >2 anos sem peso diferenciado. A forma atual de um lutador pode ser radicalmente diferente da histórica.

### Fontes Únicas
Basear análise em apenas uma fonte (só UFC Stats ou só Sherdog). Cruzamento de fontes reduz erros e lacunas.

### Fraquezas não Rankeadas
Listar fraquezas do oponente sem ordenar por relevância para o matchup específico. A fraqueza mais importante para explorar depende dos pontos fortes DO LUTADOR ANALISADO.
