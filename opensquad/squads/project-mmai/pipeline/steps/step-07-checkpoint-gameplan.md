---
type: checkpoint
---

# Checkpoint 2: Validação do Gameplan

The Review irá executar esta validação antes de prosseguir para a síntese final.

## O que será revisado

The Review carregará gameplan.json e executará a validação:

- **Planos A/B/C**: presença, gatilhos de ativação, especificidade das instruções
- **Counters**: cada counter tem cue de reconhecimento e ação específica?
- **Breakdown por round**: todos os rounds cobertos com instrução de corner?
- **Cross-validação com análises**: cada instrução tem suporte em biomechanical-analysis.json ou fighter-metrics.json?
- **Executabilidade**: as instruções podem ser aplicadas em luta sem interpretação complexa?
- **Score**: 1-10 com critérios declarados
- **Recomendação**: APROVAR, APROVAR COM RESSALVAS ou REJEITAR

## Pergunta ao usuário

> O gameplan estratégico está pronto para revisão. Deseja ajustar algum aspecto estratégico ou adicionar informações antes de gerar os entregáveis finais (documento completo, script Python e briefing pré-luta)?

Se o usuário aprovar, o pipeline avança para o Step 08 (Síntese Final).
Se o usuário quiser ajustes, fornecer o feedback e o Step 05 será re-executado com as correções.
