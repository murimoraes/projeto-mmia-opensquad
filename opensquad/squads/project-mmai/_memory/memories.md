# Squad Memory: MMIA Fight Intelligence

## Estilo de Escrita
- Outputs em português do Brasil, tom direto e objetivo — sem floreios
- Briefing deve ter linguagem de corner (fala para o lutador, não sobre ele)
- Gameplan em tabelas sempre que comparando dados

## Design Visual
- Frontend estilo Coinbase: fundo #000000, azul #0052FF, verde #00D395, vermelho #FF4D4D
- Fonte Inter (Google Fonts), layout card-based
- Dashboard carrega JSON da pasta output/ automaticamente

## Estrutura de Conteúdo
- Plano A (default) + Plano B (fallback grappling) + Plano C (decisão R3) — sempre 3 planos
- Counters específicos com: cue visual + ação exata + prioridade
- Breakdown por round: instrução de corner ao final de cada round
- Projeção de fadiga: modelo R1=1.0 / R2=0.965 / R3=0.885, penalidade layoff -8%

## Proibições Explícitas
- Nunca dar conselho genérico como "seja agressivo no R3" sem especificar a cue e a ação
- Nunca omitir as limitações do modelo (sem vídeo = inferência histórica, não verdade absoluta)
- Nunca recomendar grappling defensivo sem especificar qual escape (hip escape, whizzer, etc.)

## Técnico (específico do squad)
- WebFetch bloqueado para vídeos de MMA — usar historical_pattern_inference
- Tapology e Sherdog frequentemente retornam 403 — coletar dados via WebSearch snippets
- completeness_score mínimo aceitável: 0.4 (abaixo = abortar e alertar usuário)
- Script Python usa MediaPipe Pose com min_detection_confidence=0.7, min_tracking_confidence=0.5, sampling 6fps
- Stance e reach dos lutadores frequentemente não disponíveis em circuitos regionais brasileiros
