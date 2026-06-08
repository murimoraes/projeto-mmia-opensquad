# Research Brief — MMIA Fight Intelligence

## Domínio: Análise de MMA com Visão Computacional

### Fontes de Dados Disponíveis

#### Vídeo
- YouTube: highlights, lutas completas, treinos públicos, entrevistas pós-luta
- Redes sociais: Instagram (sparring clips), Twitter/X (análises de fãs), UFC Fight Pass
- Formato preferido: MP4, resolução mínima 720p a 30fps para skeleton tracking confiável

#### Estatísticas Oficiais
- **UFC Stats** (ufcstats.com): significant strikes by position/target, takedown attempts vs. landed, submission attempts, fight time, strike accuracy
- **Sherdog** (sherdog.com): histórico completo, resultados, método de vitória/derrota, organizações
- **Tapology** (tapology.com): ratings, histórico detalhado, cards de luta, rankings regionais
- **FightMatrix**: rankings quantitativos, strength of schedule

### Frameworks de Análise Biomecânica

#### MediaPipe Pose Estimation
- 33 landmarks em modo completo, 21 em modo otimizado (mãos, cotovelos, ombros, quadris, joelhos, tornozelos + face)
- Confiança mínima recomendada: 0.7 para análise estática, 0.5 para vídeo em movimento
- Frequência de amostragem: processar a cada 3-5 frames (30fps → análise a ~6-10fps)
- Limitação: oclusão parcial durante clínch reduz acurácia; grappling no solo é desafiador

#### Classificação de Golpes
- Jab: extensão rápida do punho lead, cotovelo quase alinhado, torso levemente rotacionado
- Cross: rotação completa do quadril (>45°), punho rear, peso transferido para frente
- Hook: cotovelo a ~90°, movimento circular, quadril em rotação lateral
- Uppercut: trajetória ascendente, quadril abaixado pré-movimento, cotovelo fechado
- Pontapé baixo: elevação do joelho, extensão com shin (canela), alvo: coxa ou panturrilha
- Pontapé alto: elevação >90°, rotação do quadril, alvo: cabeça ou tronco
- Joelhada: elevação e thrust do joelho, geralmente de clínch
- Cotovelada: arco curto, alvo: cabeça ou corpo, geralmente de distância curta ou clínch

#### Métricas de Performance Quantitativas
- **Significant Strike Accuracy (SSA)**: strikes landed / strikes attempted (benchmark elite: >55%)
- **Takedown Accuracy (TDA)**: takedowns landed / attempts (benchmark elite: >60%)
- **Strike Output Rate (SOR)**: strikes por minuto (benchmark contendor: >5 SOR)
- **Submission Attempts (SA)**: tentativas por luta (grappler de elite: >2 por luta)
- **Distance Management Index (DMI)**: % do tempo no range ideal calculado por distância entre lutadores
- **Power Index (PI)**: (KOs + TKOs) / total_lutas * knockout_rate_do_level_do_oponente

#### Modelo de Fadiga Round-a-Round (base empírica UFC)
- R1: 100% output — linha de base
- R2: 95-98% output — fadiga mínima, pace sustentado
- R3: 85-92% output — onset de fadiga aeróbica, redução visível em wrestling
- R4: 70-85% output — fadiga significativa, gassers mais frequentes, errors técnicos aumentam
- R5: ~76% output — seletividade máxima, explosões curtas vs. pace contínuo
- Ajuste por estilo: grapplers decaem 15-20% mais rápido no striking; strikers inverso

### Vocabulary Técnico do Domínio

#### Posições e Movimentos
- **Southpaw**: lutador que luta com a direita à frente
- **Orthodox**: lutador que luta com a esquerda à frente
- **Stance**: postura básica de luta
- **Footwork**: movimentação dos pés — pivôs, side-steps, retreats, pressão
- **Clínch**: corpo-a-corpo em pé
- **Dirty boxing**: golpes curtos de clínch
- **Sprawl**: defesa de takedown baixando os quadris
- **Shuck**: defesa de single leg girando o corpo
- **Half guard**: guarda parcial no solo
- **Mount**: posição dominante em cima do oponente
- **Back take**: pegar as costas do oponente

#### Estratégia
- **Gameplan**: plano estratégico para uma luta específica
- **Contingency**: plano alternativo para cenários imprevistos
- **Pressure fighter**: lutador que avança constantemente
- **Counter-fighter**: lutador que espera e contraataca
- **Southpaw trap**: armadilha posicional para lutadores destros
- **Jabbing range**: distância de jab (1-1.5m)
- **Boxing range**: distância de cross/hook/uppercut (0.5-1m)
- **Kicking range**: distância de chutes (1.5-2m)
- **Grappling range**: distância de takedown e clínch (<0.5m)

### Padrões de Output Esperados

#### JSON Biomecânico
Estrutura com: fighter_id, fight_id, frame_range, pose_sequence (landmarks por frame), strike_classifications (tipo, confiança, timestamp), footwork_efficiency (distância percorrida/output gerado), fatigue_markers (velocidade de striking ao longo do tempo), combos_detected

#### JSON Métricas
Estrutura com: fighter_profile (id, nome, record), career_stats (SSA, TDA, SOR, PI), round_breakdown (stats por round por luta), matchup_comparison (lutador vs oponente em cada dimensão), fatigue_projection (output estimado por round), risk_windows (rounds/situações de maior risco)

#### Documento de Gameplan
Estrutura: Executive Summary → Plano A (abordagem primária, fases por round) → Plano B (se plano A falhar) → Plano C (cenário de emergência) → Counters específicos ao oponente → Breakdown round-a-round → Drill recommendations

### Limitações Conhecidas e Workarounds
- Vídeos de baixa resolução (<480p): usar estatísticas para compensar análise visual
- Oclusão em grappling: focar nos primeiros 5s de cada exchange de takedown
- Dados históricos vs. forma atual: dar peso 2x maior aos últimos 3 fights
- Lutadores com poucos fights (<5): aumentar margem de erro nas projeções em 30%
