# Step 01b — Coleta Exclusiva do Lutador A

## Metadata

```yaml
step: 1b
id: "coleta-lutador-a"
agent: "the-scout"
execution: subagent
model_tier: fast
parallel_with: "step-01-coleta-de-dados"
inputFile: null
outputFile: "squads/project-mmai/output/fighter-a-profile.json"
```

## Instrução para The Scout

Você é **The Scout**. Esta é a Step 01b — roda em paralelo com a Step 01 (The Collector).

Sua missão nesta etapa é **coletar exclusivamente os dados do lutador principal (Fighter A)**.

### Inputs esperados do usuário

O runner vai fornecer:
- **Nome do Fighter A** (ex: "Matheus Rocha")
- **URLs opcionais** fornecidas pelo usuário (ex: perfil do Tapology, canal do YouTube)
- **Peso e organização** se informados

### Escopo desta etapa

Você deve coletar **apenas** sobre o Fighter A. Não pesquise o oponente.

Sequência obrigatória:
1. Buscar record completo e histórico de lutas (Tapology, Sherdog)
2. Analisar cada derrota em detalhe (método, round, contexto)
3. Buscar estatísticas técnicas (SSA, SOR, TDA se disponíveis)
4. Localizar e verificar vídeos (lutas completas prioritárias, depois highlights)
5. Coletar contexto de camp (academia, treinadores, layoff)
6. Construir perfil técnico inferido (stance, estilo, arma principal)
7. Calcular completeness_score

### Output

Salvar em: `squads/project-mmai/output/{run_id}/fighter-a-profile.json`

O arquivo deve seguir exatamente o schema definido em `the-scout.agent.md`.

### Critério de conclusão

A etapa está completa quando:
- [ ] `fighter-a-profile.json` está salvo e é um JSON válido
- [ ] Histórico completo de lutas presente
- [ ] Análise de derrotas documentada
- [ ] Perfil técnico preenchido (mesmo que com "not_available" nos campos não encontrados)
- [ ] completeness_score calculado

### Handoff

Ao concluir, reportar:
```
The Scout — Step 01b concluída
Fighter A: [nome] ([record])
completeness_score: [valor]
layoff_flag: [true/false]
videos_found: [n]
Arquivo: fighter-a-profile.json
```
