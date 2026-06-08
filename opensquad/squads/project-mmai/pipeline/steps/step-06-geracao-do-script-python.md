---
execution: subagent
agent: the-biomechanical
inputFile: squads/project-mmai/output/biomechanical-analysis.json
outputFile: squads/project-mmai/output/mma-analysis.py
model_tier: powerful
---

# Step 06: Geração do Script Python

## Context Loading

Carregue estes arquivos antes de executar:
- `squads/project-mmai/output/fighter-data.json` — dados coletados (nomes dos lutadores, contexto)
- `squads/project-mmai/output/biomechanical-analysis.json` — análise biomecânica com landmarks e parâmetros MediaPipe
- `squads/project-mmai/output/fighter-metrics.json` — métricas, fórmulas e modelo de fadiga
- `squads/project-mmai/agents/the-biomechanical.agent.md` — persona e princípios técnicos
- `squads/project-mmai/pipeline/data/research-brief.md` — parâmetros MediaPipe, referências técnicas
- `squads/project-mmai/pipeline/data/output-examples.md` — exemplo de mma-analysis.py de referência

## Instruções

### Process

1. **Definir a estrutura modular do script**: Organizar em módulos funcionais: (a) imports e configuração, (b) funções de carregamento de dados, (c) funções de análise de pose (MediaPipe), (d) funções de classificação de strikes, (e) funções de cálculo de métricas, (f) funções de visualização, (g) main() com argparse.

2. **Implementar funções de pose estimation com MediaPipe**: Implementar `setup_mediapipe()` com os parâmetros corretos (min_detection_confidence=0.7, min_tracking_confidence=0.5). Implementar `process_video_frame(frame, pose)` que retorna lista de landmarks normalizados. Incluir tratamento de oclusão e baixa confiança.

3. **Implementar funções de classificação de golpes**: Implementar `classify_strike(landmarks, prev_landmarks)` usando os padrões de pose do research-brief. Cobrir: jab, cross, hook (L/R), uppercut, low kick, body kick. Retornar sempre: `{"type": "...", "confidence": 0.0}`.

4. **Implementar funções de métricas**: Implementar: `calculate_power_index(record)`, `project_fatigue(base_output, rounds)`, `calculate_edge(fighter_metric, opponent_metric)`, `calculate_footwork_efficiency(positions)`. Documentar cada função com sua fórmula em docstring.

5. **Implementar visualizações com matplotlib**: Pelo menos 3 visualizações: (a) `plot_strike_distribution(strike_data, fighter_name)` — gráfico de barras, (b) `plot_fatigue_projection(projections, fighter_name)` — linha temporal, (c) `plot_matchup_comparison(fighter_metrics, opponent_metrics)` — radar chart ou barras comparativas. Salvar como PNG na pasta output.

6. **Implementar main() com argparse**: Parâmetros obrigatórios: `--fighter` (nome/id do lutador), `--opponent` (nome/id do oponente). Parâmetros opcionais: `--data-path` (default: ./data), `--output` (default: ./output), `--rounds` (default: 5). Incluir `--mock` flag para rodar com dados de teste.

7. **Adicionar dados mock para teste**: Incluir função `get_mock_data()` que retorna um dataset de exemplo para testar o script sem dados reais. Garantir que `python mma-analysis.py --mock` executa sem erros.

## Output Format

O output é um script Python (.py) com esta estrutura obrigatória:

```python
"""
MMIA Fight Intelligence — MMA Analysis Script
Requirements: mediapipe>=0.10.0, opencv-python>=4.8.0, matplotlib>=3.7.0, pandas>=2.0.0, numpy>=1.24.0
Usage: python mma-analysis.py --fighter "João Silva" --opponent "Mike Thompson"
       python mma-analysis.py --mock  # Runs with test data
"""

import argparse
import json
import cv2
import mediapipe as mp
import matplotlib.pyplot as plt
import pandas as pd
import numpy as np
from pathlib import Path
from typing import Optional

# === DATA LOADING ===
def load_fighter_data(fighter_id: str, data_path: str) -> dict: ...

# === POSE ESTIMATION ===
def setup_mediapipe(): ...
def process_video_frame(frame, pose) -> list: ...

# === STRIKE CLASSIFICATION ===
def classify_strike(landmarks: list, prev_landmarks: Optional[list]) -> dict: ...

# === METRICS ===
def calculate_power_index(record: dict) -> float: ...
def project_fatigue(base_output: float, rounds: int = 5) -> dict: ...
def calculate_edge(fighter_metric: float, opponent_metric: float) -> float: ...

# === VISUALIZATIONS ===
def plot_strike_distribution(strike_data: dict, fighter_name: str, output_dir: str): ...
def plot_fatigue_projection(projections: dict, fighter_name: str, output_dir: str): ...
def plot_matchup_comparison(fighter: dict, opponent: dict, output_dir: str): ...

# === MOCK DATA ===
def get_mock_data() -> tuple: ...

# === MAIN ===
def main():
    parser = argparse.ArgumentParser(...)
    ...

if __name__ == "__main__":
    main()
```

## Output Example

Ver `pipeline/data/output-examples.md` — Exemplo 3 (mma-analysis.py). O script gerado deve ter qualidade similar ou superior, com todas as funções implementadas (não apenas assinaturas) e os dados mock funcionais.

Requisitos mínimos para o script de exemplo:
- Pelo menos 80 linhas de código real (não contando comentários e imports)
- `main()` completo e executável
- `get_mock_data()` retornando dados realistas
- `project_fatigue()` com os decay factors corretos (R1:1.0, R2:0.965, R3:0.885, R4:0.775, R5:0.76)
- `classify_strike()` com lógica real de landmarks (não pseudo-código)
- Pelo menos uma visualização completamente implementada (não stub)

## Veto Conditions

Rejeitar e refazer se qualquer uma destas condições for verdadeira:
1. Script com stubs ou `pass` em funções críticas — o entregável final deve ser executável, não um esqueleto
2. Ausência de `main()` com `argparse` — sem isso, o script não é reutilizável
3. Ausência de `get_mock_data()` ou flag `--mock` — impossível testar sem dados reais

## Quality Criteria

- [ ] Script executa sem erros com `python mma-analysis.py --mock`
- [ ] Dependências declaradas no header do arquivo (requirements comment)
- [ ] main() com argparse e parâmetros obrigatórios (--fighter, --opponent)
- [ ] Pelo menos 3 visualizações implementadas (não stubs)
- [ ] classify_strike() com lógica real de landmarks
- [ ] project_fatigue() com os decay factors corretos do modelo
- [ ] Funções com docstrings mínimas documentando a fórmula/algoritmo
